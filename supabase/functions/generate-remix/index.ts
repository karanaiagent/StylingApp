import { requireUser } from '../_shared/auth.ts';
import { callGeminiImage, hasVisionProvider } from '../_shared/ai.ts';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { base64ToBytes, bytesToBase64, mimeFromPath } from '../_shared/image-bytes.ts';

const LOOK_CAP = 25;
const MODEL_PATH = 'shared/look-model-base.jpg';

type PieceSnap = {
  id?: string;
  category?: string;
  label?: string;
  color?: string;
  colorName?: string;
  pattern?: string;
  imagePath?: string;
  bucket?: string;
};

type Body = {
  lookLocalId?: string;
};

function garmentLine(piece: PieceSnap, index: number) {
  const label = piece.label || piece.category || 'garment';
  const color = piece.colorName || piece.color || '';
  const pattern = piece.pattern || '';
  return `Image ${index + 2}: ${piece.category || 'item'} — ${label}${color ? `, colour ${color}` : ''}${pattern ? `, pattern ${pattern}` : ''}.`;
}

async function downloadObject(
  client: { storage: { from: (bucket: string) => { download: (path: string) => Promise<{ data: Blob | null; error: { message?: string } | null }> } } },
  bucket: string,
  path: string,
) {
  const { data, error } = await client.storage.from(bucket).download(path);
  if (error || !data) return null;
  return {
    bytes: new Uint8Array(await data.arrayBuffer()),
    mimeType: mimeFromPath(path),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);

  try {
    const ctx = await requireUser(req);
    if (!hasVisionProvider()) {
      return jsonResponse({ ok: false, error: 'Look generation is unavailable right now' }, 503);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    const lookLocalId = body.lookLocalId?.trim() || '';
    if (!lookLocalId) {
      return jsonResponse({ error: 'lookLocalId is required' }, 400);
    }

    const userId = ctx.user.id;
    const db = ctx.admin ?? ctx.supabase;

    const { data: look, error: lookError } = await ctx.supabase
      .from('looks')
      .select('*')
      .eq('user_id', userId)
      .eq('local_id', lookLocalId)
      .maybeSingle();

    if (lookError) {
      return jsonResponse({ ok: false, error: lookError.message }, 500);
    }
    if (!look) {
      return jsonResponse({ ok: false, error: 'Look not found' }, 404);
    }

    if (look.generation_status === 'ready' && look.cover_url) {
      const signed = await ctx.supabase.storage.from('outfits').createSignedUrl(look.cover_url, 60 * 60);
      return jsonResponse({
        ok: true,
        lookLocalId,
        coverPath: look.cover_url,
        coverUrl: signed.data?.signedUrl ?? null,
        reused: true,
      });
    }

    const { count, error: countError } = await ctx.supabase
      .from('looks')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('source', 'remix')
      .eq('generation_status', 'ready');

    if (countError) {
      return jsonResponse({ ok: false, error: countError.message }, 500);
    }
    if ((count ?? 0) >= LOOK_CAP) {
      return jsonResponse({ ok: false, error: 'Look generation limit reached' }, 429);
    }

    const pieces = Array.isArray(look.piece_snapshot) ? (look.piece_snapshot as PieceSnap[]) : [];
    if (pieces.length < 2) {
      return jsonResponse({ ok: false, error: 'This look does not have enough uploaded items' }, 422);
    }

    await ctx.supabase
      .from('looks')
      .update({ generation_status: 'generating' })
      .eq('id', look.id)
      .eq('user_id', userId);

    const garmentImages: Array<{ mimeType: string; data: string }> = [];
    for (const piece of pieces) {
      const bucket = piece.bucket === 'items' ? 'items' : 'outfits';
      const path = piece.imagePath?.trim() || '';
      if (!path.startsWith(`${userId}/`)) {
        await ctx.supabase
          .from('looks')
          .update({ generation_status: 'failed' })
          .eq('id', look.id)
          .eq('user_id', userId);
        return jsonResponse({ ok: false, error: 'Look items must belong to your account' }, 403);
      }
      const downloaded = await downloadObject(ctx.supabase, bucket, path);
      if (!downloaded) {
        await ctx.supabase
          .from('looks')
          .update({ generation_status: 'failed' })
          .eq('id', look.id)
          .eq('user_id', userId);
        return jsonResponse({ ok: false, error: 'Could not read an uploaded clothing item' }, 400);
      }
      garmentImages.push({ mimeType: downloaded.mimeType, data: bytesToBase64(downloaded.bytes) });
    }

    const storageClient = ctx.admin ?? ctx.supabase;
    const modelPath = ctx.admin ? MODEL_PATH : `${userId}/look-model-base.jpg`;
    let model = await downloadObject(storageClient, 'outfits', modelPath);
    if (!model) {
      const created = await callGeminiImage({
        prompt:
          'Create one full-body studio photo of a single adult fashion model standing facing the camera, arms relaxed. ' +
          'The model wears only a plain seamless light beige long-sleeve base layer and matching full-length base leggings. ' +
          'No logos, no jewellery, no shoes, no shirt, no trousers, and no other fashion garments. ' +
          'Neutral seamless studio background, natural pose, photorealistic, one person only. No collage.',
        images: [],
        aspectRatio: '3:4',
        imageSize: '1K',
      });
      if (!created.ok) {
        await ctx.supabase
          .from('looks')
          .update({ generation_status: 'failed' })
          .eq('id', look.id)
          .eq('user_id', userId);
        const status = created.status === 429 || created.error === 'busy' ? 429 : 502;
        return jsonResponse({ ok: false, error: created.error }, status);
      }
      const modelBytes = base64ToBytes(created.data);
      const uploadModel = await storageClient.storage.from('outfits').upload(modelPath, modelBytes, {
        contentType: created.mimeType || 'image/jpeg',
        upsert: true,
      });
      if (uploadModel.error) {
        console.warn('[generate-remix] model cache skipped', uploadModel.error.message);
      }
      model = { bytes: modelBytes, mimeType: created.mimeType || 'image/jpeg' };
    }

    const images = [
      { mimeType: model.mimeType, data: bytesToBase64(model.bytes) },
      ...garmentImages,
    ];

    const garmentNotes = pieces.map((piece, index) => garmentLine(piece, index)).join('\n');
    const generated = await callGeminiImage({
      prompt:
        'Create one photorealistic full-body fashion photo.\n' +
        'Image 1 is only a pose and identity reference. Keep the same adult model, face, body, and studio background.\n' +
        'Ignore every garment on Image 1. Do not keep the base layer, leggings, or any clothing from Image 1.\n' +
        `${garmentNotes}\n` +
        'Dress the model in ONLY the clothing items from the reference photos after Image 1. ' +
        'Copy each uploaded garment’s colour, pattern, cut, and design from its photo as closely as possible. ' +
        'Do not add any jacket, shirt, trousers, dress, shoes, bag, or jewellery that was not provided. ' +
        'If shoes were not provided, keep the feet out of frame and do not invent shoes. ' +
        'Show one person wearing one complete outfit. ' +
        'Do not create a collage, flat lay, product grid, split screen, or a second outfit.',
      images,
      aspectRatio: '3:4',
      imageSize: '1K',
    });

    if (!generated.ok) {
      await ctx.supabase
        .from('looks')
        .update({ generation_status: 'failed' })
        .eq('id', look.id)
        .eq('user_id', userId);
      const status = generated.status === 429 || generated.error === 'busy' ? 429 : 502;
      return jsonResponse({ ok: false, error: generated.error }, status);
    }

    const coverPath = `${userId}/looks/${lookLocalId}.jpg`;
    const coverBytes = base64ToBytes(generated.data);
    const uploaded = await db.storage.from('outfits').upload(coverPath, coverBytes, {
      contentType: generated.mimeType?.includes('png') ? 'image/png' : 'image/jpeg',
      upsert: true,
    });
    if (uploaded.error) {
      await ctx.supabase
        .from('looks')
        .update({ generation_status: 'failed' })
        .eq('id', look.id)
        .eq('user_id', userId);
      return jsonResponse({ ok: false, error: uploaded.error.message }, 500);
    }

    const { error: updateError } = await ctx.supabase
      .from('looks')
      .update({
        cover_url: coverPath,
        generation_status: 'ready',
      })
      .eq('id', look.id)
      .eq('user_id', userId);

    if (updateError) {
      return jsonResponse({ ok: false, error: updateError.message }, 500);
    }

    const signed = await ctx.supabase.storage.from('outfits').createSignedUrl(coverPath, 60 * 60);
    return jsonResponse({
      ok: true,
      lookLocalId,
      coverPath,
      coverUrl: signed.data?.signedUrl ?? null,
      reused: false,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
