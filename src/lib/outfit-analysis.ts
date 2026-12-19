/**
 * Wardrobe-build analysis.
 *
 * Each first-build upload is one clothing item. The full photo is kept.
 * Category, colour, and style come from the tag-outfit Edge Function.
 */

import { tagClothingItem } from '@/lib/api/tag-item';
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

/** Bump when item-tag contract changes — forces re-analysis. */
export const ANALYSIS_VERSION = 8;

const FALLBACK_ITEM_LABEL =
  /^(top|bottom|shoes|dress|outerwear|bag|jewellery|jewelry)\s*#\d+$/i;

export function isFallbackItemLabel(label: string | undefined) {
  return FALLBACK_ITEM_LABEL.test((label || '').trim());
}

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
  /** Present when the item was tagged from the uploaded photo. */
  analysisVersion?: number;
  colorName?: string;
  pattern?: string;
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

/** Neutral affinity — pieces can appear in any occasion filter. */
function openOccasions(): OccasionAffinity {
  return { Casual: 0.9, Work: 0.85, Date: 0.8, Weekend: 0.9 };
}

export class ItemTagError extends Error {
  retake: boolean;
  constructor(message: string, retake = false) {
    super(message);
    this.name = 'ItemTagError';
    this.retake = retake;
  }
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
    pieces?.length === 1 &&
      pieces.every(
        (piece) =>
          piece.analysisVersion === ANALYSIS_VERSION && Boolean(piece.imageUri),
      ),
  );
}

function occasionForStyle(style: StyleFamily): keyof OccasionAffinity {
  if (style === 'formal') return 'Work';
  if (style === 'evening') return 'Date';
  if (style === 'casual') return 'Weekend';
  return 'Casual';
}

/**
 * Tag one uploaded clothing photo. The piece image is the original item photo.
 * imagePath must already be stored under the signed-in user's outfits folder.
 */
export async function analyzeOutfitPhotoAsync(
  outfitId: string,
  uri: string,
  _outfitIndex: number,
  imagePath?: string,
): Promise<Pick<AnalyzedOutfit, 'pieces' | 'dominantColors' | 'primaryOccasion' | 'style' | 'analysisVersion'>> {
  if (!imagePath) {
    throw new ItemTagError('Could not upload this clothing item for tagging.');
  }

  const tagged = await tagClothingItem(imagePath);
  if (!tagged.ok) {
    if ('retake' in tagged && tagged.retake) {
      throw new ItemTagError(tagged.reason, true);
    }
    throw new ItemTagError(
      'error' in tagged ? tagged.error : 'Could not identify this clothing item',
    );
  }

  const renderUri = resolveOutfitRenderUri(outfitId, uri) || uri;
  const style = tagged.tag.style;
  const piece: AnalyzedPiece = {
    id: `${outfitId}-item`,
    outfitId,
    imageUri: renderUri,
    category: tagged.tag.category,
    label: tagged.tag.label,
    color: tagged.tag.color,
    colorName: tagged.tag.colorName,
    pattern: tagged.tag.pattern,
    style,
    focus: 'center',
    occasions: openOccasions(),
    analysisVersion: ANALYSIS_VERSION,
  };

  return {
    pieces: [piece],
    dominantColors: [tagged.tag.color],
    primaryOccasion: occasionForStyle(style),
    style,
    analysisVersion: ANALYSIS_VERSION,
  };
}

/**
 * Daily journal photos are full outfits, not single closet items.
 * Keep the previous zone-crop matcher for that separate calendar flow.
 */
export async function analyzeJournalOutfitPhotoAsync(
  outfitId: string,
  uri: string,
  outfitIndex: number,
): Promise<Pick<AnalyzedOutfit, 'pieces' | 'dominantColors' | 'primaryOccasion' | 'style' | 'analysisVersion'>> {
  const zones = zonesForOutfitIndex(outfitIndex);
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
      color: 'taupe',
      style: 'smart',
      focus: zone.focus,
      occasions: openOccasions(),
      analysisVersion: ANALYSIS_VERSION,
    });
  }

  return {
    pieces,
    dominantColors: ['taupe'],
    primaryOccasion: 'Casual',
    style: 'smart',
    analysisVersion: ANALYSIS_VERSION,
  };
}

/**
 * Sync path cannot tag a photo. Callers must use analyzeOutfitPhotoAsync.
 */
export function analyzeOutfitPhoto(
  _outfitId: string,
  _uri: string,
  _outfitIndex: number,
): Pick<AnalyzedOutfit, 'pieces' | 'dominantColors' | 'primaryOccasion' | 'style' | 'analysisVersion'> {
  return {
    pieces: [],
    dominantColors: [],
    primaryOccasion: 'Casual',
    style: 'smart',
    analysisVersion: ANALYSIS_VERSION,
  };
}
