/**
 * Journal outfit detection — hybrid (zone crops + closet match).
 *
 * Not real vision: geometric body zones from the day's photo, then match
 * each zone to the user's closet by category/colour. Swap this module later
 * for a vision API without changing Journal UI.
 */

import type { CompareSuggestion, DetectedLogItem } from '@/data/mock-daily-log';
import type { WardrobeItem as FlatLayItem } from '@/data/mock-looks';
import {
  analyzeJournalOutfitPhotoAsync,
  colorsMatch,
  type AnalyzedPiece,
  type ColorFamily,
  type PieceCategory,
} from '@/lib/outfit-analysis';
import type { WardrobeItem } from '@/lib/wardrobe-items';

const DISPLAY_NAME: Record<PieceCategory, string> = {
  top: 'Top',
  bottom: 'Trousers',
  outerwear: 'Outerwear',
  dress: 'Dress',
  shoes: 'Shoes',
  bag: 'Bag',
  jewellery: 'Jewellery',
};

const FILL_ORDER: PieceCategory[] = [
  'top',
  'bottom',
  'outerwear',
  'dress',
  'shoes',
  'bag',
  'jewellery',
];

function titleCaseColor(color: ColorFamily) {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

function cleanLabel(label: string, category: PieceCategory) {
  const trimmed = label.replace(/\s*#\d+\s*$/i, '').trim();
  return trimmed || DISPLAY_NAME[category];
}

function hashSeed(input: string) {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

function pickClosetMatch(
  piece: AnalyzedPiece,
  closet: WardrobeItem[],
  used: Set<string>,
): WardrobeItem | null {
  const sameCategory = closet.filter(
    (item) => item.category === piece.category && !used.has(item.id),
  );
  if (!sameCategory.length) return null;

  const colourHit = sameCategory.find((item) => colorsMatch(item.color, piece.color));
  if (colourHit) return colourHit;

  // Soft fallback: any unused piece in a related apparel slot.
  return sameCategory[0] ?? null;
}

/**
 * Detect garments from a journal photo and match them to the closet.
 * Interface kept stable for a future vision-backend swap.
 */
export async function detectJournalItems(
  photoUri: string,
  closet: WardrobeItem[],
  opts?: { logKey?: string },
): Promise<DetectedLogItem[]> {
  const logKey = opts?.logKey ?? `journal-${Date.now()}`;
  const outfitId = `journal-${logKey}`;
  const outfitIndex = hashSeed(logKey) % 12;

  let pieces: AnalyzedPiece[] = [];
  try {
    const analysis = await analyzeJournalOutfitPhotoAsync(outfitId, photoUri, outfitIndex);
    pieces = analysis.pieces ?? [];
  } catch {
    // Crop pipeline failed — fall through to empty; caller still saves the photo.
    pieces = [];
  }

  if (!pieces.length) {
    // Last resort: one "look" card so the UI isn't empty.
    return [
      {
        id: `detected-${outfitId}-outfit`,
        wardrobeItemId: `new-${outfitId}`,
        name: 'Outfit',
        caption: 'From today’s photo',
        isNew: true,
        imageUri: photoUri,
        category: 'top',
      },
    ];
  }

  const used = new Set<string>();
  const detected: DetectedLogItem[] = [];

  for (const piece of pieces) {
    const match = pickClosetMatch(piece, closet, used);
    if (match) {
      used.add(match.id);
      detected.push({
        id: `detected-${piece.id}`,
        wardrobeItemId: match.id,
        name: cleanLabel(match.label, match.category),
        caption: `${titleCaseColor(match.color)} · Solid`,
        isNew: false,
        imageUri: match.imageUri || piece.imageUri || photoUri,
        category: match.category,
        color: match.color,
      });
    } else {
      detected.push({
        id: `detected-${piece.id}`,
        wardrobeItemId: `new-${piece.id}`,
        name: DISPLAY_NAME[piece.category],
        caption: `${titleCaseColor(piece.color)} · Solid`,
        isNew: true,
        imageUri: piece.imageUri || photoUri,
        category: piece.category,
        color: piece.color,
      });
    }
  }

  return detected;
}

export function buildWoreDescription(detected: DetectedLogItem[]) {
  if (!detected.length) {
    return 'Outfit logged from today’s photo.';
  }

  const colours = Array.from(
    new Set(
      detected
        .map((item) => item.color)
        .filter((c): c is ColorFamily => Boolean(c))
        .map(titleCaseColor),
    ),
  );
  const names = detected.slice(0, 3).map((item) => item.name.toLowerCase());
  const pieceLine =
    names.length === 1
      ? names[0]
      : names.length === 2
        ? `${names[0]} and ${names[1]}`
        : `${names[0]}, ${names[1]}, and ${names[2]}`;

  if (colours.length) {
    return `A ${colours.slice(0, 2).join(' and ').toLowerCase()} look with ${pieceLine} from today’s photo.`;
  }
  return `Logged with ${pieceLine} from today’s photo.`;
}

function fillLookFromCloset(
  seedIds: string[],
  closet: WardrobeItem[],
  preferColors: ColorFamily[],
  limit = 5,
): WardrobeItem[] {
  const used = new Set(seedIds);
  const picked: WardrobeItem[] = [];

  for (const id of seedIds) {
    const item = closet.find((row) => row.id === id);
    if (item) {
      picked.push(item);
      used.add(item.id);
    }
  }

  for (const category of FILL_ORDER) {
    if (picked.length >= limit) break;
    if (picked.some((item) => item.category === category)) continue;

    const pool = closet.filter((item) => item.category === category && !used.has(item.id));
    const colourHit =
      preferColors.length > 0
        ? pool.find((item) => preferColors.some((c) => colorsMatch(item.color, c)))
        : undefined;
    const next = colourHit ?? pool[0];
    if (next) {
      picked.push(next);
      used.add(next.id);
    }
  }

  // Top up with any remaining closet pieces if still short.
  if (picked.length < Math.min(3, closet.length)) {
    for (const item of closet) {
      if (picked.length >= limit) break;
      if (used.has(item.id)) continue;
      picked.push(item);
      used.add(item.id);
    }
  }

  return picked.slice(0, limit);
}

/**
 * Build a Suggested Look from detected journal items + closet remix fill.
 */
export function buildJournalCompare(
  detected: DetectedLogItem[],
  closet: WardrobeItem[],
  dateLabel: string,
): CompareSuggestion {
  const matchedIds = detected.filter((d) => !d.isNew).map((d) => d.wardrobeItemId);
  const preferColors = detected
    .map((d) => d.color)
    .filter((c): c is ColorFamily => Boolean(c));

  const lookItems = fillLookFromCloset(matchedIds, closet, preferColors, 5);

  // If closet is empty, surface the day's crops so Suggested isn't blank.
  const fallbackDetected = lookItems.length
    ? []
    : detected.filter((d) => Boolean(d.imageUri)).slice(0, 4);

  const itemIds = lookItems.length
    ? lookItems.map((item) => item.id)
    : fallbackDetected.map((d) => d.wardrobeItemId);

  const imagesById: Record<string, string> = {};
  const labelsById: Record<string, string> = {};

  for (const item of lookItems) {
    if (item.imageUri) imagesById[item.id] = item.imageUri;
    labelsById[item.id] = cleanLabel(item.label, item.category);
  }
  for (const d of fallbackDetected) {
    if (d.imageUri) imagesById[d.wardrobeItemId] = d.imageUri;
    labelsById[d.wardrobeItemId] = d.name;
  }
  // Keep crop URIs for matched detections too (extra safety).
  for (const d of detected) {
    if (d.imageUri && !imagesById[d.wardrobeItemId]) {
      imagesById[d.wardrobeItemId] = d.imageUri;
    }
    if (!labelsById[d.wardrobeItemId]) labelsById[d.wardrobeItemId] = d.name;
  }

  const moreLikeThisIds = closet
    .filter((item) => !itemIds.includes(item.id))
    .filter((item) =>
      preferColors.length
        ? preferColors.some((c) => colorsMatch(item.color, c))
        : true,
    )
    .slice(0, 4)
    .map((item) => item.id);

  for (const id of moreLikeThisIds) {
    const item = closet.find((row) => row.id === id);
    if (item?.imageUri) imagesById[id] = item.imageUri;
    if (item) labelsById[id] = cleanLabel(item.label, item.category);
  }

  const matchedCount = matchedIds.length;
  const insightTitle =
    matchedCount > 0
      ? 'Pieces from your closet'
      : 'Fresh pieces from today’s photo';
  const insightBody =
    matchedCount > 0
      ? `We matched ${matchedCount} item${matchedCount === 1 ? '' : 's'} from this log to your wardrobe, then filled a refined look around them.`
      : 'Your closet didn’t have clear matches yet, so this suggestion leans on today’s photo crops. Add wardrobe uploads to unlock closet-based remixes.';

  return {
    title: 'A refined take on today’s look',
    description: 'A closet-aware remix inspired by what you logged.',
    subtitle: `A refined take on your ${dateLabel} look with pieces from your wardrobe.`,
    insightTitle,
    insightBody,
    itemIds,
    moreLikeThisIds,
    coverItems: itemIds.slice(0, 4),
    imagesById,
    labelsById,
  };
}

/** Map suggestion + closet → FlatLay / mock WardrobeItem shape. */
export function resolveCompareLookItems(
  suggestion: Pick<CompareSuggestion, 'itemIds' | 'imagesById' | 'labelsById'>,
  closet: WardrobeItem[],
): FlatLayItem[] {
  const items: FlatLayItem[] = [];
  for (const id of suggestion.itemIds) {
    const closetItem = closet.find((row) => row.id === id);
    const uri = suggestion.imagesById?.[id] || closetItem?.imageUri || '';
    if (!uri) continue;
    const name =
      suggestion.labelsById?.[id] ||
      (closetItem ? cleanLabel(closetItem.label, closetItem.category) : 'Piece');
    items.push({
      id,
      name,
      category: (closetItem?.category ?? 'top') as FlatLayItem['category'],
      colors: closetItem ? [closetItem.color] : ['taupe'],
      image: { uri },
    });
  }
  return items;
}
