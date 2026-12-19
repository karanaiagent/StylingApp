import { requireUser } from '../_shared/auth.ts';
import { hasVisionProvider } from '../_shared/ai.ts';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { checkFace } from '../_shared/face-check.ts';
import { classifyMeasured } from '../_shared/skin-classify.ts';
import { libraryForSeason } from '../_shared/season-library.ts';
import { measureFace } from '../_shared/skin-measure.ts';
import { writeScanCopy } from '../_shared/skin-text.ts';

const SCAN_VERSION = 2;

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

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);

  try {
    const ctx = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Body;
    const userId = ctx.user.id;

    if (!hasVisionProvider()) {
      return jsonResponse(
        { ok: false, error: 'Scan is unavailable right now' },
        503,
      );
    }

    let imageBase64 = body.imageBase64?.trim() || '';
    let mimeType = body.mimeType || 'image/jpeg';
    let facePath = body.facePath?.trim() || '';
    let imageBytes: Uint8Array | null = null;

    if (!imageBase64 && facePath) {
      if (!facePath.startsWith(`${userId}/`)) {
        return jsonResponse({ error: 'facePath must be under your user folder' }, 403);
      }
      const client = ctx.supabase;
      const { data, error } = await client.storage.from('faces').download(facePath);
      if (error || !data) {
        return jsonResponse({ error: error?.message || 'Could not download face image' }, 400);
      }
      imageBytes = new Uint8Array(await data.arrayBuffer());
      imageBase64 = bytesToBase64(imageBytes);
      if (facePath.toLowerCase().endsWith('.png')) mimeType = 'image/png';
      else if (facePath.toLowerCase().endsWith('.webp')) mimeType = 'image/webp';
      else mimeType = 'image/jpeg';
    }

    if (!imageBase64) {
      return jsonResponse({ error: 'Provide facePath or imageBase64' }, 400);
    }
    if (!imageBytes) {
      imageBytes = base64ToBytes(imageBase64);
    }

    // 1) Quality gate + regions
    const face = await checkFace(imageBase64, mimeType);
    if (!face.ok) {
      if ('retake' in face && face.retake) {
        return jsonResponse({ ok: false, retake: true, reason: face.reason }, 422);
      }
      const status = face.status === 429 || face.error === 'busy' ? 429 : 502;
      return jsonResponse({ ok: false, error: face.error }, status);
    }

    // 2) Measure pixels
    const measuredResult = measureFace(imageBytes, face.regions);
    if (!measuredResult.ok) {
      return jsonResponse(
        { ok: false, retake: true, reason: measuredResult.reason },
        422,
      );
    }

    const measured = {
      skin_hex: measuredResult.measured.skin_hex,
      hair_hex: measuredResult.measured.hair_hex,
      eye_hex: measuredResult.measured.eye_hex,
      L: measuredResult.measured.lab.L,
      a: measuredResult.measured.lab.a,
      b: measuredResult.measured.lab.b,
      ita: measuredResult.measured.ita,
      hue: measuredResult.measured.hue,
      chroma: measuredResult.measured.chroma,
      contrast: measuredResult.measured.contrast,
    };

    console.log('[analyze-skin] measured', JSON.stringify({
      ...measured,
      pixel_count: measuredResult.measured.pixel_count,
      white_balanced: measuredResult.measured.white_balanced,
    }));

    // 3) Classify
    const classified = classifyMeasured({
      lab: { L: measured.L, a: measured.a, b: measured.b },
      ita: measured.ita,
      hue: measured.hue,
      chroma: measured.chroma,
      contrast: measured.contrast,
    });
    console.log('[analyze-skin] classified', JSON.stringify(classified));

    // 4) Season library + depth adjust
    const library = libraryForSeason(classified.season, measured.L);

    // 5) Text-only Gemini (template fallback — never a preset profile)
    const copy = await writeScanCopy({ classified, library, measured });

    // 6) Assemble SkinAnalysisResult (+ measured / confidence / scan_version)
    const analysis = {
      quality: 'ok' as const,
      skin_tone: classified.skin_tone,
      undertone: classified.undertone,
      undertone_label: copy.undertone_label,
      undertone_hex: measured.skin_hex,
      headline: copy.headline,
      description: copy.description,
      what_it_means: copy.what_it_means,
      season_palette: classified.season,
      season_detail: library.season_detail,
      palette_description: copy.palette_description,
      best_colors: library.best_colors,
      avoid_colors: library.avoid_colors,
      best_metal: library.best_metal,
      second_metal: library.second_metal,
      stone_matches: library.stone_matches,
      measured,
      confidence: classified.confidence,
      scan_version: SCAN_VERSION,
    };

    // 7) Save style_profile with the signed-in user client (RLS applies).
    const db = ctx.supabase;
    const scannedAt = new Date().toISOString();

    const { error: profileErr } = await db.from('profiles').upsert(
      {
        id: userId,
        email: ctx.user.email ?? '',
        full_name: (ctx.user.user_metadata as { full_name?: string })?.full_name ?? '',
      },
      { onConflict: 'id' },
    );
    if (profileErr) {
      console.error('profiles upsert', profileErr);
      return jsonResponse(
        { ok: false, error: profileErr.message || 'Could not save profile' },
        500,
      );
    }

    const { error: styleErr } = await db.from('style_profile').upsert(
      {
        user_id: userId,
        skin_tone: analysis.skin_tone,
        undertone: analysis.undertone,
        season_palette: analysis.season_palette,
        best_colors: analysis.best_colors,
        avoid_colors: analysis.avoid_colors,
        best_metal: analysis.best_metal.name,
        stone_matches: analysis.stone_matches.map((s) => s.name),
        skin_hex: measured.skin_hex,
        hair_hex: measured.hair_hex,
        eye_hex: measured.eye_hex,
        lab_l: measured.L,
        lab_a: measured.a,
        lab_b: measured.b,
        ita: measured.ita,
        hue: measured.hue,
        chroma: measured.chroma,
        confidence: classified.confidence,
        season_key: classified.season,
        scan_version: SCAN_VERSION,
        scanned_at: scannedAt,
        analysis,
      },
      { onConflict: 'user_id' },
    );
    if (styleErr) {
      console.error('style_profile upsert', styleErr);
      return jsonResponse(
        { ok: false, error: styleErr.message || 'Could not save style profile' },
        500,
      );
    }

    // 8) Delete face photo from storage (keep numbers only)
    if (facePath) {
      const storage = ctx.supabase;
      const { error: removeErr } = await storage.storage.from('faces').remove([facePath]);
      if (removeErr) {
        console.warn('[analyze-skin] face delete failed', removeErr.message);
      } else {
        console.log('[analyze-skin] face photo deleted', facePath);
      }
    }

    return jsonResponse({
      ok: true,
      provider: 'gemini',
      analysis,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error(err);
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
