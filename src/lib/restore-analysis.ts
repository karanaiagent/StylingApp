import type {
  ColorChip,
  MetalMatch,
  SkinAnalysisResult,
  StoneMatch,
} from '@/data/mock-style-profile';
import type { Database, Json } from '@/lib/database.types';

type StyleRow = Database['public']['Tables']['style_profile']['Row'];

const UNDERTONES = new Set(['warm', 'cool', 'neutral', 'olive']);

function asUndertone(value: string | null | undefined): SkinAnalysisResult['undertone'] {
  if (value && UNDERTONES.has(value)) {
    return value as SkinAnalysisResult['undertone'];
  }
  return 'neutral';
}

function defaultUndertoneLabel(undertone: SkinAnalysisResult['undertone']): string {
  switch (undertone) {
    case 'cool':
      return 'Cool Rosy';
    case 'olive':
      return 'Olive Neutral';
    case 'neutral':
      return 'True Neutral';
    case 'warm':
    default:
      return 'Warm Golden';
  }
}

function secondMetalFrom(bestName: string): MetalMatch {
  const name = bestName.toLowerCase();
  if (name.includes('silver') || name.includes('platinum')) {
    return {
      name: 'White Gold',
      reason: 'Saved as a complementary metal from your colour analysis.',
    };
  }
  if (name.includes('mixed')) {
    return {
      name: 'Yellow Gold',
      reason: 'Saved as a complementary metal from your colour analysis.',
    };
  }
  if (name.includes('white gold')) {
    return {
      name: 'Silver & Platinum',
      reason: 'Saved as a complementary metal from your colour analysis.',
    };
  }
  return {
    name: 'Rose Gold',
    reason: 'Saved as a complementary metal from your colour analysis.',
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parseColorChips(value: Json | unknown): ColorChip[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = asRecord(item);
    if (!row || typeof row.name !== 'string' || typeof row.hex !== 'string') return [];
    return [
      {
        name: row.name,
        hex: row.hex,
        group: row.group === 'soft_neutral' ? 'soft_neutral' : 'rich_warm',
      },
    ];
  });
}

function parseAvoidColors(value: Json | unknown): { name: string; hex: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = asRecord(item);
    if (!row || typeof row.name !== 'string' || typeof row.hex !== 'string') return [];
    return [{ name: row.name, hex: row.hex }];
  });
}

function parseMetal(value: unknown, fallbackName: string): MetalMatch {
  const row = asRecord(value);
  if (row && typeof row.name === 'string' && row.name) {
    return {
      name: row.name,
      reason:
        typeof row.reason === 'string' && row.reason
          ? row.reason
          : 'Saved from your colour analysis.',
    };
  }
  return {
    name: fallbackName,
    reason: 'Saved from your colour analysis.',
  };
}

function parseStones(value: unknown, names: string[] | null | undefined): StoneMatch[] {
  if (Array.isArray(value)) {
    const parsed = value.flatMap((item) => {
      const row = asRecord(item);
      if (!row || typeof row.name !== 'string') return [];
      return [
        {
          name: row.name,
          hex: typeof row.hex === 'string' ? row.hex : '#C4A574',
        },
      ];
    });
    if (parsed.length) return parsed;
  }
  return (names ?? []).map((name) => ({ name, hex: '#C4A574' }));
}

function parseWhatItMeans(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string') && value.length) {
    return value as string[];
  }
  return fallback;
}

export function isSkinAnalysisResult(value: unknown): value is SkinAnalysisResult {
  const row = asRecord(value);
  if (!row) return false;
  return Boolean(
    typeof row.skin_tone === 'string' &&
      row.skin_tone &&
      typeof row.undertone === 'string' &&
      row.best_colors &&
      row.best_metal,
  );
}

function analysisFromStoredJson(
  value: Json | null | undefined,
  previous: SkinAnalysisResult | null,
): SkinAnalysisResult | null {
  if (!isSkinAnalysisResult(value)) return null;
  const row = value as SkinAnalysisResult;
  const undertone = asUndertone(row.undertone);
  const bestMetal = parseMetal(row.best_metal, previous?.best_metal.name || 'Mixed Metals');
  return {
    quality: row.quality === 'retake' ? 'retake' : 'ok',
    retake_reason: row.retake_reason,
    skin_tone: row.skin_tone,
    undertone,
    undertone_label: row.undertone_label || previous?.undertone_label || defaultUndertoneLabel(undertone),
    undertone_hex: row.undertone_hex || previous?.undertone_hex || '#C4A574',
    headline: row.headline || previous?.headline || row.season_palette || row.skin_tone,
    description: row.description || previous?.description || `Your saved colour analysis is ${row.skin_tone}.`,
    what_it_means: parseWhatItMeans(row.what_it_means, previous?.what_it_means ?? [
      `${bestMetal.name} flatters your saved undertone`,
      `Build looks from your saved colour palette`,
      `Your saved skin tone is ${row.skin_tone}`,
    ]),
    season_palette: row.season_palette || previous?.season_palette || '',
    season_detail: row.season_detail || previous?.season_detail || row.season_palette || '',
    palette_description:
      row.palette_description || previous?.palette_description || 'Colours saved from your completed face scan.',
    best_colors: parseColorChips(row.best_colors).length
      ? parseColorChips(row.best_colors)
      : previous?.best_colors ?? [],
    avoid_colors: parseAvoidColors(row.avoid_colors).length
      ? parseAvoidColors(row.avoid_colors)
      : previous?.avoid_colors ?? [],
    best_metal: bestMetal,
    second_metal: parseMetal(row.second_metal, previous?.second_metal.name || secondMetalFrom(bestMetal.name).name),
    stone_matches: parseStones(row.stone_matches, previous?.stone_matches.map((s) => s.name)),
    measured: row.measured ?? previous?.measured,
    confidence: row.confidence ?? previous?.confidence,
    scan_version: row.scan_version ?? previous?.scan_version,
    provider: row.provider ?? previous?.provider,
  };
}

/**
 * Restore a completed scan from this user's saved style_profile.
 * Uses stored analysis JSON when present, otherwise rebuilds from saved columns.
 * Never invents a mock scan for an account that has not scanned.
 */
export function analysisFromStyleRow(
  row: StyleRow,
  previous: SkinAnalysisResult | null,
): SkinAnalysisResult | null {
  const fromJson = analysisFromStoredJson(row.analysis, previous);
  if (fromJson?.skin_tone) return fromJson;
  if (!row.skin_tone) return previous?.skin_tone ? previous : null;

  const undertone = asUndertone(row.undertone);
  const bestColors = parseColorChips(row.best_colors);
  const avoidColors = parseAvoidColors(row.avoid_colors);
  const metalName = row.best_metal || previous?.best_metal.name || 'Mixed Metals';
  const season = row.season_palette || row.season_key || previous?.season_palette || '';
  const skinHex = row.skin_hex || previous?.measured?.skin_hex || previous?.undertone_hex || '#C4A574';
  const measured =
    row.skin_hex && row.lab_l != null
      ? {
          skin_hex: row.skin_hex,
          hair_hex: row.hair_hex || previous?.measured?.hair_hex || '#000000',
          eye_hex: row.eye_hex || previous?.measured?.eye_hex || '#4A3728',
          L: row.lab_l,
          a: row.lab_a ?? previous?.measured?.a ?? 0,
          b: row.lab_b ?? previous?.measured?.b ?? 0,
          ita: row.ita ?? previous?.measured?.ita ?? 0,
          hue: row.hue ?? previous?.measured?.hue ?? 60,
          chroma: row.chroma ?? previous?.measured?.chroma ?? 0,
          contrast: previous?.measured?.contrast ?? 35,
        }
      : previous?.measured;

  return {
    quality: 'ok',
    skin_tone: row.skin_tone,
    undertone,
    undertone_label: previous?.undertone_label || defaultUndertoneLabel(undertone),
    undertone_hex: skinHex,
    headline: previous?.headline || season || row.skin_tone,
    description:
      previous?.description ||
      `Your saved colour analysis is ${row.skin_tone}${season ? ` in the ${season} season` : ''}.`,
    what_it_means:
      previous?.what_it_means?.length
        ? previous.what_it_means
        : [
            `${metalName} flatters your saved undertone`,
            'Build looks from your saved colour palette',
            `Your saved skin tone is ${row.skin_tone}`,
          ],
    season_palette: season,
    season_detail: previous?.season_detail || row.season_key || season,
    palette_description:
      previous?.palette_description || 'Colours saved from your completed face scan.',
    best_colors: bestColors.length ? bestColors : previous?.best_colors ?? [],
    avoid_colors: avoidColors.length ? avoidColors : previous?.avoid_colors ?? [],
    best_metal: {
      name: metalName,
      reason: previous?.best_metal.reason || 'Saved from your colour analysis.',
    },
    second_metal: previous?.second_metal?.name
      ? previous.second_metal
      : secondMetalFrom(metalName),
    stone_matches: parseStones(null, row.stone_matches?.length ? row.stone_matches : previous?.stone_matches.map((s) => s.name)),
    measured,
    confidence: row.confidence ?? previous?.confidence,
    scan_version: row.scan_version ?? previous?.scan_version,
  };
}
