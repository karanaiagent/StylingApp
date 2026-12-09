import { requireUser } from '../_shared/auth.ts';
import { callVisionJson, hasVisionProvider, skinAnalysisSystemPrompt } from '../_shared/ai.ts';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { mockSkinAnalysisFromSeed } from '../_shared/skin-fallback.ts';

type Body = {
  /** Storage path inside the `faces` bucket: `<uid>/....jpg` */
  facePath?: string;
  /** Optional raw base64 (no data: prefix) — useful for early testing */
  imageBase64?: string;
  mimeType?: string;
};

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(binary);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);

  try {
    const ctx = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Body;
    const userId = ctx.user.id;

    let imageBase64 = body.imageBase64?.trim() || '';
    let mimeType = body.mimeType || 'image/jpeg';
    let facePath = body.facePath?.trim() || '';

    if (!imageBase64 && facePath) {
      // Enforce user folder
      if (!facePath.startsWith(`${userId}/`)) {
        return jsonResponse({ error: 'facePath must be under your user folder' }, 403);
      }
      const client = ctx.admin ?? ctx.supabase;
      const { data, error } = await client.storage.from('faces').download(facePath);
      if (error || !data) {
        return jsonResponse({ error: error?.message || 'Could not download face image' }, 400);
      }
      const bytes = new Uint8Array(await data.arrayBuffer());
      imageBase64 = bytesToBase64(bytes);
      if (facePath.toLowerCase().endsWith('.png')) mimeType = 'image/png';
      if (facePath.toLowerCase().endsWith('.webp')) mimeType = 'image/webp';
    }

    if (!imageBase64) {
      return jsonResponse({ error: 'Provide facePath or imageBase64' }, 400);
    }

    let analysis: Record<string, unknown>;
    let provider = 'mock';

    if (hasVisionProvider()) {
      const vision = await callVisionJson({
        system: skinAnalysisSystemPrompt(),
        prompt: 'Analyse this face for personal colour / Style DNA. Return JSON only.',
        imageBase64,
        mimeType,
      });
      if (!vision.ok) {
        return jsonResponse({ error: vision.error }, 502);
      }
      analysis = vision.data;
      provider = vision.provider;
    } else {
      analysis = mockSkinAnalysisFromSeed(`${userId}:${facePath || imageBase64.slice(0, 64)}`);
    }

    if (analysis.quality === 'retake') {
      return jsonResponse(
        {
          ok: false,
          retake: true,
          reason: analysis.retake_reason || 'Please retake the photo',
          analysis,
          provider,
        },
        422,
      );
    }

    // Persist a compact style_profile row (same shape the app syncs).
    const db = ctx.admin ?? ctx.supabase;
    const bestMetal =
      typeof analysis.best_metal === 'object' && analysis.best_metal
        ? (analysis.best_metal as { name?: string }).name ?? null
        : null;
    const stones = Array.isArray(analysis.stone_matches)
      ? (analysis.stone_matches as { name?: string }[]).map((s) => s.name).filter(Boolean)
      : [];

    // Ensure profile exists for FK
    await db.from('profiles').upsert(
      {
        id: userId,
        email: ctx.user.email ?? '',
        full_name: (ctx.user.user_metadata as { full_name?: string })?.full_name ?? '',
      },
      { onConflict: 'id' },
    );

    const { error: styleErr } = await db.from('style_profile').upsert(
      {
        user_id: userId,
        skin_tone: analysis.skin_tone ?? null,
        undertone: analysis.undertone ?? null,
        season_palette: analysis.season_palette ?? null,
        best_colors: analysis.best_colors ?? [],
        avoid_colors: analysis.avoid_colors ?? [],
        best_metal: bestMetal,
        stone_matches: stones,
      },
      { onConflict: 'user_id' },
    );
    if (styleErr) {
      console.error('style_profile upsert', styleErr);
    }

    return jsonResponse({
      ok: true,
      provider,
      analysis,
      facePath: facePath || null,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error(err);
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
