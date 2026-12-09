import type {
  CoverKey,
  DailyLook,
  LookSource,
  WardrobeCategory,
  WardrobeItem,
} from '@/data/mock-looks';
import { localDateKey } from '@/data/mock-looks';
import type { ColorFamily } from '@/lib/outfit-analysis';
import type { RemixLook } from '@/lib/remix-engine';
import {
  EMPTY_STYLE_PREFS,
  hasMeaningfulPrefs,
  scoreOutfitForPrefs,
  type StylePrefs,
} from '@/lib/style-prefs';
import { COLOR_HEX } from '@/lib/wardrobe-items';
import { resolveOutfitRenderUri } from '@/lib/wardrobe-image-store';
import type { UploadedOutfit } from '@/stores/wardrobe';

function coverForOccasion(occasion: string | null | undefined): CoverKey {
  switch (occasion) {
    case 'Work':
      return 'presentation';
    case 'Date':
      return 'date';
    case 'Weekend':
      return 'travel';
    default:
      return 'daily';
  }
}

function resolveOutfitUri(outfit: UploadedOutfit) {
  return resolveOutfitRenderUri(outfit.id, outfit.uri) || outfit.uri;
}

function pieceLiveItems(outfit: UploadedOutfit): WardrobeItem[] {
  const items: WardrobeItem[] = [];
  for (const piece of outfit.pieces ?? []) {
    const uri =
      resolveOutfitRenderUri(piece.id, piece.imageUri) || resolveOutfitUri(outfit);
    if (!uri) continue;
    items.push({
      id: piece.id,
      name: piece.label.replace(/\s*#\d+\s*$/i, ''),
      category: piece.category as WardrobeCategory,
      colors: [COLOR_HEX[(piece.color as ColorFamily) ?? 'taupe'] ?? '#8A7E74'],
      image: { uri },
    });
  }
  return items;
}

function accentsFromOutfit(outfit: UploadedOutfit) {
  const fromPieces = (outfit.pieces ?? []).map(
    (p) => COLOR_HEX[(p.color as ColorFamily) ?? 'taupe'] ?? '#C4A574',
  );
  const fromDominant = (outfit.dominantColors ?? []).map(
    (c) => COLOR_HEX[c] ?? '#C4A574',
  );
  return Array.from(new Set([...fromPieces, ...fromDominant])).slice(0, 4);
}

/**
 * Today's Look = ONE full outfit photo the user uploaded.
 * No FlatLay collage, no stock models, no multi-outfit grid.
 */
export function outfitToDailyLook(
  outfit: UploadedOutfit,
  outfitIndex: number,
  source: LookSource = 'daily',
): DailyLook | null {
  const heroImageUri = resolveOutfitUri(outfit);
  if (!heroImageUri) return null;

  const liveItems = pieceLiveItems(outfit);
  const occasion = outfit.primaryOccasion ?? 'Casual';
  const title =
    source === 'alternate'
      ? `Outfit #${outfitIndex + 1}`
      : source === 'occasion'
        ? `${occasion} Look`
        : `Today's Outfit`;

  return {
    id: `today-${outfit.id}-${source}`,
    seedId: outfit.id,
    title,
    occasion,
    occasionId: String(occasion).toLowerCase(),
    itemIds: liveItems.map((item) => item.id),
    slots: {
      outfit: liveItems
        .filter((i) => ['top', 'bottom', 'outerwear', 'dress'].includes(i.category))
        .map((i) => i.id),
    },
    liveItems,
    heroImageUri,
    remixId: undefined,
    displayMode: 'outfit',
    colorAccent: accentsFromOutfit(outfit).length
      ? accentsFromOutfit(outfit)
      : ['#C4A574', '#F3EEE7'],
    stylingTip: 'This is one outfit from your wardrobe — wear it as photographed, or remix pieces in Looks.',
    advice: 'Chosen from photos you uploaded. No stock models.',
    reason: 'Your wardrobe',
    coverKey: coverForOccasion(occasion),
    weather: { tempF: 72, condition: 'Partly cloudy' },
    source,
    status: 'suggested',
    date: localDateKey(),
    createdAt: new Date().toISOString(),
  };
}

export function isDemoDailyLook(look: DailyLook | null | undefined) {
  if (!look) return true;
  if (look.displayMode === 'remix' && look.remixId && look.liveItems?.length) return false;
  if (look.heroImageUri) return false;
  if (look.liveItems?.length) return false;
  return (
    look.seedId.startsWith('look-') ||
    look.itemIds.some((id) => id.startsWith('w-'))
  );
}

export function isPinnedRemixLook(look: DailyLook | null | undefined) {
  return Boolean(
    look &&
      (look.displayMode === 'remix' || look.remixId) &&
      look.liveItems &&
      look.liveItems.length > 0,
  );
}

function indexedOutfits(outfits: UploadedOutfit[]) {
  return outfits
    .map((outfit, index) => ({ outfit, index }))
    .filter((row) => Boolean(resolveOutfitUri(row.outfit)));
}

function daySalt() {
  const day = localDateKey();
  let hash = 0;
  for (let i = 0; i < day.length; i += 1) hash = (hash * 31 + day.charCodeAt(i)) >>> 0;
  return hash;
}

function rankOutfitsForPrefs(
  rows: { outfit: UploadedOutfit; index: number }[],
  prefs: StylePrefs,
  salt = 0,
) {
  return [...rows].sort((a, b) => {
    const scoreA = scoreOutfitForPrefs(a.outfit, prefs) + ((a.index + salt) % 7) * 0.01;
    const scoreB = scoreOutfitForPrefs(b.outfit, prefs) + ((b.index + salt) % 7) * 0.01;
    return scoreB - scoreA;
  });
}

export function pickDailyFromOutfits(
  outfits: UploadedOutfit[],
  excludeSeedIds: string[] = [],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): DailyLook | null {
  const rows = indexedOutfits(outfits);
  if (!rows.length) return null;
  const available = rows.filter((row) => !excludeSeedIds.includes(row.outfit.id));
  const pool = available.length ? available : rows;
  const salt = daySalt();

  if (hasMeaningfulPrefs(prefs)) {
    const ranked = rankOutfitsForPrefs(pool, prefs, salt);
    const pick = ranked[0]!;
    const look = outfitToDailyLook(pick.outfit, pick.index, 'daily');
    if (!look) return null;
    return {
      ...look,
      reason: 'Matched to your Style DNA preferences',
      advice: 'Picked using your body shape, dress codes, and style personality.',
    };
  }

  // Stable-ish pick for the calendar day so Today doesn't jump every open.
  const pick = pool[salt % pool.length]!;
  return outfitToDailyLook(pick.outfit, pick.index, 'daily');
}

export function pickAlternateFromOutfits(
  outfits: UploadedOutfit[],
  excludeSeedIds: string[] = [],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): DailyLook | null {
  const rows = indexedOutfits(outfits);
  if (!rows.length) return null;
  const available = rows.filter((row) => !excludeSeedIds.includes(row.outfit.id));
  const pool = available.length ? available : rows;
  const ranked = hasMeaningfulPrefs(prefs)
    ? rankOutfitsForPrefs(pool, prefs, daySalt() + 11)
    : pool;
  // Skip the top daily pick when possible so alternate feels different.
  const pick = ranked.length > 1 ? ranked[1]! : ranked[0]!;
  return outfitToDailyLook(pick.outfit, pick.index, 'alternate');
}

type OccasionFamily = 'Work' | 'Date' | 'Weekend' | 'Casual';

function occasionFamilyFromLabel(label: string): OccasionFamily {
  const text = label.toLowerCase();
  if (/interview|work|presentation|office|meeting|client|formal/.test(text)) {
    return 'Work';
  }
  if (/date|wedding|night|party|evening|girls|dinner|cocktail/.test(text)) {
    return 'Date';
  }
  if (/gym|travel|weekend|sport|airport|vacation|casual day/.test(text)) {
    return 'Weekend';
  }
  return 'Casual';
}

/**
 * Score how well an uploaded outfit fits a chosen occasion.
 * Higher = better match. Never returns a random first item when better options exist.
 */
function scoreOutfitForOccasion(
  outfit: UploadedOutfit,
  family: OccasionFamily,
  label: string,
): number {
  const text = label.toLowerCase();
  const primary = (outfit.primaryOccasion ?? 'Casual') as OccasionFamily;
  const style = outfit.style ?? 'smart';
  const categories = new Set((outfit.pieces ?? []).map((p) => p.category));

  let score = 0;

  // Strong match on tagged occasion
  if (primary === family) score += 100;
  else if (
    (family === 'Work' && primary === 'Casual' && style === 'smart') ||
    (family === 'Casual' && primary === 'Weekend') ||
    (family === 'Weekend' && primary === 'Casual')
  ) {
    score += 35;
  } else {
    score -= 20;
  }

  // Style fit
  if (family === 'Work') {
    if (style === 'formal') score += 50;
    else if (style === 'smart') score += 35;
    else if (style === 'evening') score += 10;
    else score -= 15;
    if (categories.has('outerwear')) score += 25;
    if (categories.has('bottom')) score += 10;
    if (categories.has('dress') && /interview|presentation/.test(text)) score += 8;
  }

  if (family === 'Date') {
    if (style === 'evening') score += 50;
    else if (style === 'smart') score += 30;
    else if (style === 'formal') score += 25;
    else score -= 10;
    if (categories.has('dress')) score += 30;
    if (categories.has('jewellery')) score += 15;
    if (/wedding/.test(text) && (categories.has('dress') || style === 'evening')) score += 20;
    if (/gym/.test(text)) score -= 40;
  }

  if (family === 'Weekend') {
    if (style === 'casual') score += 50;
    else if (style === 'smart') score += 20;
    else score -= 10;
    if (categories.has('shoes')) score += 10;
    if (/gym/.test(text)) {
      if (style === 'casual') score += 25;
      if (categories.has('outerwear')) score -= 5;
      if (categories.has('dress')) score -= 25;
    }
    if (/travel/.test(text) && (categories.has('bag') || categories.has('shoes'))) {
      score += 15;
    }
  }

  if (family === 'Casual') {
    if (style === 'casual' || style === 'smart') score += 40;
    if (categories.has('top') && categories.has('bottom')) score += 15;
  }

  // Soft piece-level occasion affinity when present
  for (const piece of outfit.pieces ?? []) {
    const affinity = piece.occasions?.[family] ?? 0;
    score += affinity * 12;
  }

  return score;
}

export function pickOccasionFromOutfits(
  outfits: UploadedOutfit[],
  occasionLabel: string,
  excludeSeedIds: string[] = [],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): DailyLook | null {
  const rows = indexedOutfits(outfits);
  if (!rows.length) return null;

  const family = occasionFamilyFromLabel(occasionLabel);
  const ranked = [...rows]
    .map((row) => ({
      ...row,
      score:
        scoreOutfitForOccasion(row.outfit, family, occasionLabel) +
        scoreOutfitForPrefs(row.outfit, prefs) * 0.45,
    }))
    .sort((a, b) => b.score - a.score);

  // Prefer a different outfit than the one currently excluded, but only among good matches.
  const bestScore = ranked[0]?.score ?? 0;
  const goodEnough = ranked.filter((row) => row.score >= bestScore - 25);
  const notCurrent =
    goodEnough.find((row) => !excludeSeedIds.includes(row.outfit.id)) || goodEnough[0] || ranked[0];

  if (!notCurrent) return null;

  const look = outfitToDailyLook(notCurrent.outfit, notCurrent.index, 'occasion');
  if (!look) return null;

  const fitNote =
    notCurrent.score >= 80
      ? `Best match in your wardrobe for ${occasionLabel}.`
      : notCurrent.score >= 40
        ? `Closest outfit you uploaded for ${occasionLabel}.`
        : `From your wardrobe — limited ${occasionLabel.toLowerCase()} options uploaded yet.`;

  return {
    ...look,
    occasion: occasionLabel,
    occasionId: family.toLowerCase(),
    title: occasionLabel,
    advice: fitNote,
    stylingTip: fitNote,
    reason: `Occasion: ${family}`,
  };
}

/**
 * Wear Today from a remix — keep the EXACT same pieces the user saw on the
 * remix detail screen (collage), not a different single wardrobe photo.
 */
export function remixLookToDailyLook(
  remix: RemixLook,
  outfits: UploadedOutfit[],
  source: LookSource = 'daily',
): DailyLook | null {
  if (!remix.pieces?.length) return null;

  const liveItems: WardrobeItem[] = [];
  for (const piece of remix.pieces) {
    const outfit = outfits.find((row) => row.id === piece.outfitId);
    const uri =
      resolveOutfitRenderUri(piece.id, piece.imageUri) ||
      resolveOutfitRenderUri(piece.outfitId, outfit?.uri || piece.imageUri) ||
      piece.imageUri ||
      outfit?.uri;
    if (!uri) continue;
    liveItems.push({
      id: piece.id,
      name: piece.label.replace(/\s*#\d+\s*$/i, ''),
      category: piece.category as WardrobeCategory,
      colors: [COLOR_HEX[(piece.color as ColorFamily) ?? 'taupe'] ?? '#8A7E74'],
      image: { uri },
    });
  }

  if (liveItems.length < 1) return null;

  const accents = Array.from(
    new Set(
      remix.pieces.map(
        (p) => COLOR_HEX[(p.color as ColorFamily) ?? 'taupe'] ?? '#C4A574',
      ),
    ),
  ).slice(0, 4);

  return {
    id: `today-remix-${remix.id}`,
    seedId: remix.id,
    title: remix.title,
    occasion: remix.occasion,
    occasionId: remix.occasion.toLowerCase(),
    itemIds: liveItems.map((item) => item.id),
    slots: {
      outfit: liveItems
        .filter((i) => ['top', 'bottom', 'outerwear', 'dress'].includes(i.category))
        .map((i) => i.id),
    },
    liveItems,
    heroImageUri: undefined,
    remixId: remix.id,
    displayMode: 'remix',
    colorAccent: accents.length ? accents : ['#C4A574', '#F3EEE7'],
    stylingTip: remix.description || 'This is the remix look you chose to wear today.',
    advice: 'Pinned from Looks — same pieces you selected.',
    reason: 'Wear Today from remix',
    coverKey: coverForOccasion(remix.occasion),
    weather: { tempF: 72, condition: 'Partly cloudy' },
    source,
    status: 'suggested',
    date: localDateKey(),
    createdAt: new Date().toISOString(),
  };
}

/** @deprecated use pickDailyFromOutfits */
export function pickDailyFromRemix(
  _remixLooks: RemixLook[],
  excludeSeedIds: string[] = [],
  outfits: UploadedOutfit[] = [],
) {
  return pickDailyFromOutfits(outfits, excludeSeedIds);
}
