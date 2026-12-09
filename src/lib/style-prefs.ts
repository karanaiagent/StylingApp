import type { RemixOccasion } from '@/lib/remix-engine';
import type { ColorFamily, PieceCategory, StyleFamily } from '@/lib/outfit-analysis';
import { COLOR_HEX } from '@/lib/wardrobe-items';

export type StylePrefs = {
  bodyShape: string | null;
  dressCodes: string[];
  styleVibes: string[];
  favoriteColorHexes: string[];
};

export const EMPTY_STYLE_PREFS: StylePrefs = {
  bodyShape: null,
  dressCodes: [],
  styleVibes: [],
  favoriteColorHexes: [],
};

/** Dress-code → occasions & garment styles we should lean toward. */
const DRESS_CODE_FIT: Record<
  string,
  { occasions: RemixOccasion[]; styles: StyleFamily[] }
> = {
  corporate: { occasions: ['Work'], styles: ['formal', 'smart'] },
  casual: { occasions: ['Casual', 'Weekend'], styles: ['casual', 'smart'] },
  creative: { occasions: ['Casual', 'Date'], styles: ['smart', 'evening'] },
  student: { occasions: ['Casual', 'Weekend'], styles: ['casual'] },
  active: { occasions: ['Weekend', 'Casual'], styles: ['casual'] },
};

/** Style personality → preferred StyleFamily. */
const VIBE_STYLE_FIT: Record<string, StyleFamily[]> = {
  classic: ['formal', 'smart'],
  minimalist: ['smart', 'casual'],
  trendy: ['smart', 'evening'],
  bohemian: ['casual', 'evening'],
  streetwear: ['casual'],
  elegant: ['formal', 'evening'],
  sporty: ['casual'],
  romantic: ['evening', 'smart'],
};

/**
 * Body-shape styling heuristics (soft boosts, never hard blocks).
 * Mirrors the tips shown in onboarding.
 */
const BODY_CATEGORY_BOOST: Record<string, Partial<Record<PieceCategory, number>>> = {
  hourglass: { dress: 18, top: 10, bottom: 10 },
  triangle: { top: 22, outerwear: 14, jewellery: 10, bag: 6 },
  round: { outerwear: 16, dress: 12, top: 10 },
  rectangle: { dress: 16, bag: 8, jewellery: 10, outerwear: 8 },
  inverted_triangle: { bottom: 22, shoes: 10, dress: 12, bag: 6 },
};

function hexDistance(a: string, b: string) {
  const parse = (hex: string) => {
    const h = hex.replace('#', '').trim();
    if (h.length < 6) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  };
  const left = parse(a);
  const right = parse(b);
  if (!left || !right) return 999;
  return Math.abs(left.r - right.r) + Math.abs(left.g - right.g) + Math.abs(left.b - right.b);
}

export function preferredOccasions(prefs: StylePrefs): RemixOccasion[] {
  const set = new Set<RemixOccasion>();
  for (const code of prefs.dressCodes) {
    for (const occasion of DRESS_CODE_FIT[code]?.occasions ?? []) set.add(occasion);
  }
  return Array.from(set);
}

export function preferredStyles(prefs: StylePrefs): StyleFamily[] {
  const set = new Set<StyleFamily>();
  for (const code of prefs.dressCodes) {
    for (const style of DRESS_CODE_FIT[code]?.styles ?? []) set.add(style);
  }
  for (const vibe of prefs.styleVibes) {
    for (const style of VIBE_STYLE_FIT[vibe] ?? []) set.add(style);
  }
  return Array.from(set);
}

export function scoreOccasionForPrefs(occasion: RemixOccasion, prefs: StylePrefs): number {
  const preferred = preferredOccasions(prefs);
  if (!preferred.length) return 0;
  if (preferred.includes(occasion)) return 40;
  // Soft neighbors
  if (occasion === 'Casual' && preferred.includes('Weekend')) return 12;
  if (occasion === 'Weekend' && preferred.includes('Casual')) return 12;
  if (occasion === 'Work' && preferred.includes('Casual')) return 4;
  return -8;
}

export function scoreStyleForPrefs(style: StyleFamily | string | undefined, prefs: StylePrefs): number {
  if (!style) return 0;
  const preferred = preferredStyles(prefs);
  if (!preferred.length) return 0;
  if (preferred.includes(style as StyleFamily)) return 28;
  return -6;
}

export function scoreCategoryForBody(
  category: PieceCategory | string | undefined,
  prefs: StylePrefs,
): number {
  if (!category || !prefs.bodyShape) return 0;
  const table = BODY_CATEGORY_BOOST[prefs.bodyShape];
  if (!table) return 0;
  return table[category as PieceCategory] ?? 0;
}

export function scoreColorForPrefs(
  color: ColorFamily | string | undefined,
  prefs: StylePrefs,
): number {
  if (!color || !prefs.favoriteColorHexes.length) return 0;
  const hex = COLOR_HEX[(color as ColorFamily) ?? 'taupe'] ?? String(color);
  let best = 999;
  for (const fav of prefs.favoriteColorHexes) {
    best = Math.min(best, hexDistance(hex, fav));
  }
  if (best <= 40) return 22;
  if (best <= 90) return 10;
  if (best <= 140) return 3;
  return -4;
}

/** Score a remix look against the user's Style DNA prefs. */
export function scoreRemixLookForPrefs(
  look: {
    occasion: RemixOccasion;
    pieces: { category: string; color: string; style: string }[];
  },
  prefs: StylePrefs,
): number {
  let score = scoreOccasionForPrefs(look.occasion, prefs);
  for (const piece of look.pieces) {
    score += scoreStyleForPrefs(piece.style, prefs) * 0.35;
    score += scoreCategoryForBody(piece.category, prefs) * 0.5;
    score += scoreColorForPrefs(piece.color, prefs) * 0.4;
  }
  return score;
}

/** Score a full wardrobe outfit photo for Today / alternate. */
export function scoreOutfitForPrefs(
  outfit: {
    primaryOccasion?: string;
    style?: string;
    dominantColors?: string[];
    pieces?: { category: string; color: string; style?: string }[];
  },
  prefs: StylePrefs,
): number {
  const occasion = (outfit.primaryOccasion ?? 'Casual') as RemixOccasion;
  let score = scoreOccasionForPrefs(occasion, prefs);
  score += scoreStyleForPrefs(outfit.style, prefs);

  for (const piece of outfit.pieces ?? []) {
    score += scoreCategoryForBody(piece.category, prefs) * 0.6;
    score += scoreColorForPrefs(piece.color, prefs) * 0.5;
    if (piece.style) score += scoreStyleForPrefs(piece.style, prefs) * 0.25;
  }

  for (const color of outfit.dominantColors ?? []) {
    score += scoreColorForPrefs(color, prefs) * 0.35;
  }

  return score;
}

export function hasMeaningfulPrefs(prefs: StylePrefs) {
  return Boolean(
    prefs.bodyShape ||
      prefs.dressCodes.length ||
      prefs.styleVibes.length ||
      prefs.favoriteColorHexes.length,
  );
}
