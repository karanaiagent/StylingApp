/**
 * Confirm undertone with two quick questions.
 * Low confidence (< 0.6): answers become a tiebreaker → seasonFrom + library
 * (no new photo, no Gemini). High confidence: save answers only.
 */

import { requireUser } from '../_shared/auth.ts';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import {
  chromaClass,
  contrastClass,
  depthFromIta,
  depthGroupFrom,
  seasonFrom,
  skinToneLabel,
  type Undertone,
} from '../_shared/skin-classify.ts';
import { libraryForSeason } from '../_shared/season-library.ts';
import { rgbToLab, type Rgb } from '../_shared/skin-measure.ts';
import { templateScanCopy } from '../_shared/skin-text.ts';

const SCAN_VERSION = 2;

type MetalAnswer = 'gold' | 'silver' | 'both';
type VeinsAnswer = 'green' | 'blue' | 'mix';

type Body = {
  metal?: string;
  veins?: string;
};

function parseMetal(value: string | undefined): MetalAnswer | null {
  if (value === 'gold' || value === 'silver' || value === 'both') return value;
  return null;
}

function parseVeins(value: string | undefined): VeinsAnswer | null {
  if (value === 'green' || value === 'blue' || value === 'mix') return value;
  return null;
}

/**
 * gold + green → warm; silver + blue → cool; both/mix (or mismatch) → neutral.
 */
export function undertoneFromAnswers(
  metal: MetalAnswer,
  veins: VeinsAnswer,
): Exclude<Undertone, 'olive'> {
  if (metal === 'both' || veins === 'mix') return 'neutral';
  if (metal === 'gold' && veins === 'green') return 'warm';
  if (metal === 'silver' && veins === 'blue') return 'cool';
  return 'neutral';
}

function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = Number.parseInt(m[1]!, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Recompute skin–hair contrast when the column was never persisted. */
function contrastFromHexes(skinHex: string | null, hairHex: string | null, skinL: number): number {
  const skin = skinHex ? hexToRgb(skinHex) : null;
  const hair = hairHex ? hexToRgb(hairHex) : null;
  if (skin && hair) {
    return rgbToLab(skin).L - rgbToLab(hair).L;
  }
  if (hair) {
    return skinL - rgbToLab(hair).L;
  }
  return 35; // medium band fallback
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();
  if (req.method !== 'POST') return jsonResponse({ error: 'POST only' }, 405);

  try {
    const ctx = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Body;
    const metal = parseMetal(body.metal?.trim());
    const veins = parseVeins(body.veins?.trim());

    if (!metal || !veins) {
      return jsonResponse(
        { ok: false, error: 'Provide metal (gold|silver|both) and veins (green|blue|mix)' },
        400,
      );
    }

    const userId = ctx.user.id;
    const db = ctx.supabase;

    const { data: row, error: loadErr } = await db
      .from('style_profile')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (loadErr) {
      console.error('confirm-tone load', loadErr);
      return jsonResponse({ ok: false, error: loadErr.message || 'Could not load style profile' }, 500);
    }
    if (!row) {
      return jsonResponse({ ok: false, error: 'No style profile yet — scan first' }, 404);
    }

    const confidence =
      typeof row.confidence === 'number' && Number.isFinite(row.confidence)
        ? row.confidence
        : 1;

    // Always persist the quiz answers.
    const answerPatch = {
      undertone_answer_metal: metal,
      undertone_answer_veins: veins,
    };

    if (confidence >= 0.6) {
      const existingAnalysis =
        row.analysis && typeof row.analysis === 'object' && !Array.isArray(row.analysis)
          ? row.analysis
          : null;
      const { error: saveErr } = await db
        .from('style_profile')
        .update({
          ...answerPatch,
          ...(existingAnalysis ? { analysis: existingAnalysis } : {}),
        })
        .eq('user_id', userId);
      if (saveErr) {
        console.error('confirm-tone save answers', saveErr);
        return jsonResponse({ ok: false, error: saveErr.message || 'Could not save answers' }, 500);
      }
      return jsonResponse({ ok: true, updated: false });
    }

    // Low confidence: tiebreaker → reclassify with saved measurements (no Gemini).
    const L = typeof row.lab_l === 'number' ? row.lab_l : null;
    const ita = typeof row.ita === 'number' ? row.ita : null;
    const chromaVal = typeof row.chroma === 'number' ? row.chroma : null;
    const skinHex = typeof row.skin_hex === 'string' ? row.skin_hex : null;

    if (L == null || ita == null || chromaVal == null || !skinHex) {
      return jsonResponse(
        { ok: false, error: 'Saved measurements are incomplete — please rescan' },
        422,
      );
    }

    const undertone = undertoneFromAnswers(metal, veins);
    const depth = depthFromIta(ita);
    const depthGroup = depthGroupFrom(depth);
    const chroma = chromaClass(chromaVal);
    const contrastVal = contrastFromHexes(skinHex, row.hair_hex ?? null, L);
    const contrast = contrastClass(contrastVal);
    const season = seasonFrom({ undertone, depthGroup, chroma, contrast });
    const skin_tone = skinToneLabel(depth, undertone);

    const library = libraryForSeason(season, L);
    const classified = {
      depth,
      depthGroup,
      undertone,
      chroma,
      contrast,
      season,
      confidence,
      skin_tone,
    };
    const copy = templateScanCopy(classified, library, skinHex);

    const measured = {
      skin_hex: skinHex,
      hair_hex: row.hair_hex || '#000000',
      eye_hex: row.eye_hex || '#4A3728',
      L,
      a: typeof row.lab_a === 'number' ? row.lab_a : 0,
      b: typeof row.lab_b === 'number' ? row.lab_b : 0,
      ita,
      hue: typeof row.hue === 'number' ? row.hue : 60,
      chroma: chromaVal,
      contrast: contrastVal,
    };

    const analysis = {
      quality: 'ok' as const,
      skin_tone,
      undertone,
      undertone_label: copy.undertone_label,
      undertone_hex: skinHex,
      headline: copy.headline,
      description: copy.description,
      what_it_means: copy.what_it_means,
      season_palette: season,
      season_detail: library.season_detail,
      palette_description: copy.palette_description,
      best_colors: library.best_colors,
      avoid_colors: library.avoid_colors,
      best_metal: library.best_metal,
      second_metal: library.second_metal,
      stone_matches: library.stone_matches,
      measured,
      confidence,
      scan_version: typeof row.scan_version === 'number' ? row.scan_version : SCAN_VERSION,
    };

    const { error: upsertErr } = await db
      .from('style_profile')
      .update({
        ...answerPatch,
        skin_tone: analysis.skin_tone,
        undertone: analysis.undertone,
        season_palette: analysis.season_palette,
        season_key: season,
        best_colors: analysis.best_colors,
        avoid_colors: analysis.avoid_colors,
        best_metal: analysis.best_metal.name,
        stone_matches: analysis.stone_matches.map((s) => s.name),
        analysis,
      })
      .eq('user_id', userId);

    if (upsertErr) {
      console.error('confirm-tone update', upsertErr);
      return jsonResponse(
        { ok: false, error: upsertErr.message || 'Could not update style profile' },
        500,
      );
    }

    return jsonResponse({ ok: true, updated: true, analysis });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error(err);
    return jsonResponse({ error: 'Unexpected server error' }, 500);
  }
});
