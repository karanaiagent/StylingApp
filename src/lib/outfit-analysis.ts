/**
 * Wardrobe-build analysis.
 *
 * Each upload is split into body-zone crops (top / bottom / shoes…).
 * Labels stay honest ("Top", "Bottom") — not invented fashion names.
 * Images are distinct cropped files so remix tiles show different garments.
 */

import { cropAndSaveZone, zonesForOutfitIndex } from '@/lib/piece-crops';
import { resolveOutfitRenderUri } from '@/lib/wardrobe-image-store';

export type PieceCategory =
  | 'top'
  | 'bottom'
  | 'outerwear'
  | 'dress'
  | 'shoes'
  | 'bag'
  | 'jewellery';

export type ColorFamily =
  | 'camel'
  | 'ivory'
  | 'black'
  | 'taupe'
  | 'cream'
  | 'navy'
  | 'charcoal'
  | 'gold'
  | 'red';

export type StyleFamily = 'formal' | 'smart' | 'casual' | 'evening';

export type OccasionAffinity = {
  Casual: number;
  Work: number;
  Date: number;
  Weekend: number;
};

export type PieceFocus =
  | 'top'
  | 'center'
  | 'bottom'
  | 'left'
  | 'right'
  | 'bottom-right'
  | 'bottom-left';

/** Bump when crop / analysis contract changes — forces re-analysis. */
export const ANALYSIS_VERSION = 6;

export type AnalyzedPiece = {
  id: string;
  outfitId: string;
  /** Cropped garment URI (or full photo fallback). */
  imageUri: string;
  category: PieceCategory;
  label: string;
  color: ColorFamily;
  style: StyleFamily;
  focus: PieceFocus;
  occasions: OccasionAffinity;
  /** Present when pieces were produced by the crop pipeline. */
  analysisVersion?: number;
};

export type AnalyzedOutfit = {
  id: string;
  uri: string;
  createdAt: string;
  status: 'ready' | 'processing';
  pieces: AnalyzedPiece[];
  dominantColors: ColorFamily[];
  primaryOccasion: keyof OccasionAffinity;
  style: StyleFamily;
  analysisVersion?: number;
};

const COLORS: ColorFamily[] = [
  'camel',
  'ivory',
  'taupe',
  'cream',
  'black',
  'navy',
  'charcoal',
  'gold',
  'red',
];

/** Compatible colour families — used as a soft preference in remix. */
export const NEUTRAL_MATCH: Record<ColorFamily, ColorFamily[]> = {
  camel: ['camel', 'ivory', 'taupe', 'cream', 'black', 'charcoal', 'gold', 'navy', 'red'],
  ivory: ['ivory', 'camel', 'taupe', 'cream', 'navy', 'black', 'gold', 'charcoal', 'red'],
  black: ['black', 'ivory', 'camel', 'charcoal', 'gold', 'taupe', 'navy', 'cream', 'red'],
  taupe: ['taupe', 'camel', 'ivory', 'cream', 'charcoal', 'black', 'navy', 'gold', 'red'],
  cream: ['cream', 'ivory', 'camel', 'taupe', 'gold', 'black', 'navy', 'charcoal', 'red'],
  navy: ['navy', 'ivory', 'cream', 'camel', 'gold', 'black', 'taupe', 'charcoal', 'red'],
  charcoal: ['charcoal', 'ivory', 'black', 'taupe', 'camel', 'cream', 'navy', 'gold', 'red'],
  gold: ['gold', 'ivory', 'camel', 'black', 'cream', 'taupe', 'navy', 'charcoal', 'red'],
  red: ['red', 'black', 'ivory', 'cream', 'navy', 'charcoal', 'gold', 'taupe', 'camel'],
};

const STYLE_COMPAT: Record<StyleFamily, StyleFamily[]> = {
  formal: ['formal', 'smart', 'evening', 'casual'],
  smart: ['smart', 'formal', 'casual', 'evening'],
  casual: ['casual', 'smart', 'formal', 'evening'],
  evening: ['evening', 'smart', 'formal', 'casual'],
};

export const CORE_CATEGORIES: PieceCategory[] = ['top', 'bottom', 'outerwear', 'dress'];

/** Categories that typically suit each occasion (soft preference). */
export const OCCASION_CATEGORY_FIT: Record<
  keyof OccasionAffinity,
  Partial<Record<PieceCategory, number>>
> = {
  Work: {
    outerwear: 1,
    top: 1,
    bottom: 1,
    shoes: 0.9,
    bag: 0.85,
    jewellery: 0.55,
    dress: 0.6,
  },
  Date: {
    dress: 1,
    top: 0.95,
    bottom: 0.85,
    shoes: 0.95,
    jewellery: 0.9,
    bag: 0.85,
    outerwear: 0.75,
  },
  Weekend: {
    top: 1,
    bottom: 1,
    shoes: 0.95,
    bag: 0.9,
    outerwear: 0.8,
    jewellery: 0.55,
    dress: 0.65,
  },
  Casual: {
    top: 1,
    bottom: 1,
    shoes: 0.95,
    bag: 0.9,
    outerwear: 0.8,
    jewellery: 0.6,
    dress: 0.7,
  },
};

function hashSeed(input: string) {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

function pickColor(seed: number, salt = 0): ColorFamily {
  return COLORS[(seed + salt) % COLORS.length]!;
}

/** Neutral affinity — pieces can appear in any occasion filter. */
function openOccasions(): OccasionAffinity {
  return { Casual: 0.9, Work: 0.85, Date: 0.8, Weekend: 0.9 };
}

export function colorsMatch(a: ColorFamily, b: ColorFamily) {
  return NEUTRAL_MATCH[a]?.includes(b) ?? a === b;
}

export function stylesMatch(a: StyleFamily, b: StyleFamily) {
  return STYLE_COMPAT[a]?.includes(b) ?? a === b;
}

export function contentPositionForFocus(focus: PieceFocus) {
  switch (focus) {
    case 'top':
      return 'top' as const;
    case 'bottom':
      return 'bottom' as const;
    case 'left':
      return 'left' as const;
    case 'right':
      return 'right' as const;
    case 'bottom-right':
      return 'bottom right' as const;
    case 'bottom-left':
      return 'bottom left' as const;
    case 'center':
    default:
      return 'center' as const;
  }
}

export function hasCropAnalysis(
  pieces: AnalyzedPiece[] | undefined,
): pieces is AnalyzedPiece[] {
  return Boolean(
    pieces?.length &&
      pieces.every(
        (piece) =>
          piece.analysisVersion === ANALYSIS_VERSION &&
          Boolean(piece.imageUri) &&
          piece.imageUri !== piece.outfitId,
      ),
  );
}

/**
 * Build closet pieces from one user upload by cropping body zones.
 * Each piece gets its own saved image file.
 */
export async function analyzeOutfitPhotoAsync(
  outfitId: string,
  uri: string,
  outfitIndex: number,
): Promise<Pick<AnalyzedOutfit, 'pieces' | 'dominantColors' | 'primaryOccasion' | 'style' | 'analysisVersion'>> {
  const seed = hashSeed(`${outfitId}:${outfitIndex}`);
  const dominant = pickColor(seed, 1);
  const secondary = pickColor(seed, 5);
  const zones = zonesForOutfitIndex(outfitIndex);
  const style: StyleFamily = outfitIndex % 4 === 0 ? 'formal' : outfitIndex % 4 === 1 ? 'casual' : 'smart';
  const primaryOccasion: keyof OccasionAffinity =
    style === 'formal' ? 'Work' : style === 'casual' ? 'Weekend' : 'Casual';

  const pieces: AnalyzedPiece[] = [];
  for (let i = 0; i < zones.length; i += 1) {
    const zone = zones[i]!;
    const pieceId = `${outfitId}-${zone.category}-${i}`;
    const stored = await cropAndSaveZone(uri, zone, pieceId);
    const renderUri = resolveOutfitRenderUri(pieceId, stored) || stored || uri;
    pieces.push({
      id: pieceId,
      outfitId,
      imageUri: renderUri,
      category: zone.category,
      label: `${zone.label} #${outfitIndex + 1}`,
      color: i === 0 ? dominant : i === 1 ? secondary : dominant,
      style,
      focus: zone.focus,
      occasions: openOccasions(),
      analysisVersion: ANALYSIS_VERSION,
    });
  }

  return {
    pieces,
    dominantColors: [dominant, secondary],
    primaryOccasion,
    style,
    analysisVersion: ANALYSIS_VERSION,
  };
}

/**
 * Sync fallback used only when crops cannot run (should be rare).
 * Prefer `analyzeOutfitPhotoAsync` everywhere in the upload/remix path.
 */
export function analyzeOutfitPhoto(
  outfitId: string,
  uri: string,
  outfitIndex: number,
): Pick<AnalyzedOutfit, 'pieces' | 'dominantColors' | 'primaryOccasion' | 'style' | 'analysisVersion'> {
  const seed = hashSeed(`${outfitId}:${outfitIndex}`);
  const dominant = pickColor(seed, 1);
  const secondary = pickColor(seed, 5);
  const zones = zonesForOutfitIndex(outfitIndex);
  const style: StyleFamily = 'smart';

  const pieces: AnalyzedPiece[] = zones.map((zone, i) => ({
    id: `${outfitId}-${zone.category}-${i}`,
    outfitId,
    imageUri: uri,
    category: zone.category,
    label: `${zone.label} #${outfitIndex + 1}`,
    color: i === 0 ? dominant : secondary,
    style,
    focus: zone.focus,
    occasions: openOccasions(),
    analysisVersion: ANALYSIS_VERSION,
  }));

  return {
    pieces,
    dominantColors: [dominant, secondary],
    primaryOccasion: 'Casual',
    style,
    analysisVersion: ANALYSIS_VERSION,
  };
}
