import { REMIX_LOOK_COUNT, REMIX_MATCH_VERSION } from '@/lib/constants';
import {
  CORE_CATEGORIES,
  isFallbackItemLabel,
  stylesMatch,
  type AnalyzedOutfit,
  type AnalyzedPiece,
  type PieceCategory,
  type PieceFocus,
  type StyleFamily,
} from '@/lib/outfit-analysis';
import {
  EMPTY_STYLE_PREFS,
  hasMeaningfulPrefs,
  scoreCategoryForBody,
  scoreColorForPrefs,
  scoreOccasionForPrefs,
  scoreRemixLookForPrefs,
  scoreStyleForPrefs,
  type StylePrefs,
} from '@/lib/style-prefs';

export type RemixFilter = 'All' | 'Casual' | 'Work' | 'Date' | 'Weekend';
export type RemixOccasion = Exclude<RemixFilter, 'All'>;

/** Garment slot in a remix look — always from a user upload photo. */
export type RemixLookPiece = {
  id: string;
  outfitId: string;
  outfitIndex: number;
  label: string;
  category: PieceCategory;
  color: string;
  colorName?: string;
  pattern?: string;
  style: StyleFamily;
  imageUri: string;
  focus: PieceFocus;
};

export type RemixLook = {
  id: string;
  title: string;
  shortItemsLine: string;
  description: string;
  occasion: RemixOccasion;
  pieces: RemixLookPiece[];
  sourceOutfitIds: string[];
  /** Single rendered image for this look — never a live multi-tile collage. */
  coverUri?: string;
  /** v10 = AI-generated model photo, one complete outfit per look. */
  matchVersion: typeof REMIX_MATCH_VERSION;
};

type CatalogPiece = AnalyzedPiece & { outfitIndex: number };

function isCore(category: PieceCategory) {
  return CORE_CATEGORIES.includes(category);
}

/** Full combination signature so the same item set is never generated twice. */
export function coreSignature(pieces: RemixLookPiece[]) {
  return pieces
    .map((p) => `${p.category}:${p.id}`)
    .sort()
    .join('|');
}

function stableLookId(pieces: RemixLookPiece[], occasion: RemixOccasion) {
  const key = `${occasion}|${[...pieces.map((p) => p.id)].sort().join('|')}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `remix-${(h >>> 0).toString(36)}`;
}

function toRemixPiece(piece: CatalogPiece): RemixLookPiece {
  return {
    id: piece.id,
    outfitId: piece.outfitId,
    outfitIndex: piece.outfitIndex,
    label: piece.label,
    category: piece.category,
    color: piece.color,
    colorName: piece.colorName,
    pattern: piece.pattern,
    style: piece.style,
    imageUri: piece.imageUri,
    focus: piece.focus,
  };
}

function hasRequiredCore(pieces: CatalogPiece[]) {
  const cats = new Set(pieces.map((p) => p.category));
  if (cats.has('dress')) return true;
  if (cats.has('top') && cats.has('bottom')) return true;
  if (cats.has('outerwear') && cats.has('bottom')) return true;
  return false;
}

export function isLookCompatible(pieces: CatalogPiece[], _occasion: RemixOccasion) {
  if (pieces.length < 2) return false;
  if (!hasRequiredCore(pieces)) return false;
  // Distinct source photos when possible (crops already isolate garments).
  const outfits = new Set(pieces.map((p) => p.outfitId));
  if (pieces.length >= 3 && outfits.size < 2) return false;
  return true;
}

const LOOK_OCCASIONS: RemixOccasion[] = ['Casual', 'Weekend', 'Work', 'Date'];

const LOOK_TITLES: Record<RemixOccasion, string[]> = {
  Casual: ['Autumn Classic', 'Urban Soft', 'Everyday Grace', 'City Neutrals'],
  Work: ['Urban Tailored', 'Boardroom Calm', 'Clean Commute', 'Desk Polish'],
  Date: ['Date Soft', 'Evening Ease', 'Night Edit', 'After-Hours'],
  Weekend: ['Weekend Linen', 'Market Morning', 'Park Afternoon', 'Sunday Ease'],
};

const NEUTRAL_COLORS = new Set(['black', 'ivory', 'cream', 'taupe', 'charcoal', 'navy', 'camel']);

function coresMatch(a: { color: string }, b: { color: string }) {
  if (a.color === b.color) return true;
  return NEUTRAL_COLORS.has(a.color) || NEUTRAL_COLORS.has(b.color);
}

function usablePiece(piece: CatalogPiece) {
  return Boolean(piece.imageUri) && !isFallbackItemLabel(piece.label);
}

function coreKey(pieces: CatalogPiece[]) {
  return pieces
    .filter((piece) => isCore(piece.category))
    .map((piece) => piece.id)
    .sort()
    .join('|');
}

function leastUsed(pieces: CatalogPiece[], pieceUsage: Map<string, number>) {
  return [...pieces].sort((a, b) => {
    const usage = (pieceUsage.get(a.id) ?? 0) - (pieceUsage.get(b.id) ?? 0);
    if (usage !== 0) return usage;
    return a.label.localeCompare(b.label);
  });
}

function pickAccessory(
  catalog: CatalogPiece[],
  category: PieceCategory,
  selected: CatalogPiece[],
  pieceUsage: Map<string, number>,
) {
  const usedIds = new Set(selected.map((piece) => piece.id));
  const usedOutfits = new Set(selected.map((piece) => piece.outfitId));
  const anchor = selected.find((piece) => isCore(piece.category)) ?? selected[0];
  const available = catalog.filter(
    (piece) =>
      piece.category === category &&
      !usedIds.has(piece.id) &&
      !usedOutfits.has(piece.outfitId),
  );
  const matching = available.filter((piece) => !anchor || coresMatch(anchor, piece));
  return leastUsed(matching.length ? matching : available, pieceUsage)[0] ?? null;
}

function occasionForPieces(pieces: CatalogPiece[], index: number, prefs: StylePrefs): RemixOccasion {
  const styles = pieces.map((piece) => piece.style);
  if (styles.includes('formal')) return 'Work';
  if (styles.includes('evening')) return 'Date';
  if (styles.every((style) => style === 'casual')) return 'Weekend';
  const ordered = [...LOOK_OCCASIONS].sort(
    (a, b) => scoreOccasionForPrefs(b, prefs) - scoreOccasionForPrefs(a, prefs),
  );
  return ordered[index % ordered.length]!;
}

function lookDescription(pieces: CatalogPiece[]) {
  const labels = pieces.map((piece) => piece.label.replace(/\s*#\d+\s*$/i, '').trim()).filter(Boolean);
  if (labels.length <= 1) return 'A complete outfit from the clothing items you uploaded.';
  if (labels.length === 2) return `${labels[0]} with ${labels[1]}.`;
  return `${labels[0]} with ${labels[1]} and ${labels[2]}.`;
}

function softItemsLine(pieces: RemixLookPiece[]) {
  const labels = pieces.map((p) => p.label.replace(/\s*#\d+\s*$/i, '').toLowerCase());
  if (labels.length <= 2) return labels.join(' & ');
  return `${labels[0]} & ${labels[1]}…`;
}

function pushLook(
  looks: RemixLook[],
  selected: CatalogPiece[],
  title: string,
  description: string,
  occasion: RemixOccasion,
  usedCoreSignatures: Set<string>,
  pieceUsage: Map<string, number>,
) {
  const pieces = selected.map(toRemixPiece);
  const coreSig = coreSignature(pieces);
  if (usedCoreSignatures.has(coreSig)) return false;
  usedCoreSignatures.add(coreSig);
  selected.forEach((piece) => {
    pieceUsage.set(piece.id, (pieceUsage.get(piece.id) ?? 0) + 1);
  });
  looks.push({
    id: stableLookId(pieces, occasion),
    title,
    shortItemsLine: softItemsLine(pieces),
    description:
      description ||
      `New pairing from ${pieces.length} pieces you already own.`,
    occasion,
    pieces,
    sourceOutfitIds: Array.from(new Set(pieces.map((p) => p.outfitId))),
    matchVersion: REMIX_MATCH_VERSION,
  });
  return true;
}

/**
 * Mix garments from the user's closet pieces into unique complete outfits.
 * `extraPieces` covers single-item adds (manual wardrobe items).
 * Returns up to REMIX_LOOK_COUNT — fewer if the closet can't support more.
 */
export function generateRemixLooks(
  outfits: AnalyzedOutfit[],
  extraPieces: AnalyzedPiece[] = [],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): RemixLook[] {
  const fromUploads: CatalogPiece[] = outfits.flatMap((outfit, index) =>
    (outfit.pieces ?? [])
      .filter((piece) => Boolean(piece.imageUri || outfit.uri))
      .map((piece) => ({
        ...piece,
        imageUri: piece.imageUri || outfit.uri,
        outfitIndex: index + 1,
        outfitId: piece.outfitId || outfit.id,
        style: piece.style ?? outfit.style ?? 'smart',
      })),
  );
  const fromManual: CatalogPiece[] = extraPieces
    .filter((piece) => Boolean(piece.imageUri))
    .map((piece, index) => ({
      ...piece,
      outfitIndex: 1000 + index,
      outfitId: piece.outfitId || `manual-${piece.id}`,
      style: piece.style ?? 'smart',
    }));
  const workingCatalog = [...fromUploads, ...fromManual].filter(usablePiece);

  if (!workingCatalog.length) return [];

  const tops = workingCatalog.filter((piece) => piece.category === 'top');
  const bottoms = workingCatalog.filter((piece) => piece.category === 'bottom');
  const dresses = workingCatalog.filter((piece) => piece.category === 'dress');
  const closetHasShoes = workingCatalog.some((piece) => piece.category === 'shoes');
  const usedCoreSignatures = new Set<string>();
  const usedCoreKeys = new Set<string>();
  const pieceUsage = new Map<string, number>();
  const looks: RemixLook[] = [];

  type CoreCandidate = { pieces: CatalogPiece[]; score: number };
  const candidates: CoreCandidate[] = [];

  for (const dress of dresses) {
    candidates.push({
      pieces: [dress],
      score:
        scoreStyleForPrefs(dress.style, prefs) +
        scoreColorForPrefs(dress.color, prefs) +
        scoreCategoryForBody(dress.category, prefs),
    });
  }

  for (const top of tops) {
    for (const bottom of bottoms) {
      if (top.outfitId === bottom.outfitId) continue;
      if (!coresMatch(top, bottom)) continue;
      if (!stylesMatch(top.style, bottom.style)) continue;
      candidates.push({
        pieces: [top, bottom],
        score:
          scoreStyleForPrefs(top.style, prefs) +
          scoreStyleForPrefs(bottom.style, prefs) +
          scoreColorForPrefs(top.color, prefs) +
          scoreColorForPrefs(bottom.color, prefs) +
          (top.color === bottom.color ? 12 : 0),
      });
    }
  }

  const ranked = [...candidates].sort((a, b) => b.score - a.score);

  const takeNext = () => {
    let best: CoreCandidate | null = null;
    let bestUsage = Number.POSITIVE_INFINITY;
    for (const candidate of ranked) {
      const key = coreKey(candidate.pieces);
      if (usedCoreKeys.has(key)) continue;
      const usage = candidate.pieces.reduce(
        (sum, piece) => sum + (pieceUsage.get(piece.id) ?? 0),
        0,
      );
      if (
        !best ||
        usage < bestUsage ||
        (usage === bestUsage && candidate.score > best.score)
      ) {
        best = candidate;
        bestUsage = usage;
      }
    }
    return best;
  };

  while (looks.length < REMIX_LOOK_COUNT) {
    const candidate = takeNext();
    if (!candidate) break;
    const key = coreKey(candidate.pieces);
    usedCoreKeys.add(key);

    const selected = [...candidate.pieces];
    if (closetHasShoes) {
      const shoes = pickAccessory(workingCatalog, 'shoes', selected, pieceUsage);
      if (!shoes) break;
      selected.push(shoes);
    }

    const extras: PieceCategory[] =
      looks.length % 3 === 0
        ? ['outerwear', 'bag']
        : looks.length % 3 === 1
          ? ['bag']
          : ['jewellery'];
    for (const category of extras) {
      if (selected.some((piece) => piece.category === 'dress') && category === 'outerwear') {
        continue;
      }
      const extra = pickAccessory(workingCatalog, category, selected, pieceUsage);
      if (extra) selected.push(extra);
    }

    if (!isLookCompatible(selected, 'Casual')) continue;

    const occasion = occasionForPieces(selected, looks.length, prefs);
    const titlePool = LOOK_TITLES[occasion];
    const added = pushLook(
      looks,
      selected,
      titlePool[looks.length % titlePool.length]!,
      lookDescription(selected),
      occasion,
      usedCoreSignatures,
      pieceUsage,
    );
    if (!added) continue;
  }

  const limited = looks.slice(0, REMIX_LOOK_COUNT);
  if (!hasMeaningfulPrefs(prefs)) return limited;

  return [...limited].sort(
    (a, b) => scoreRemixLookForPrefs(b, prefs) - scoreRemixLookForPrefs(a, prefs),
  );
}

export function isUserBackedRemixLook(look: RemixLook | null | undefined): boolean {
  return Boolean(
    look &&
      look.matchVersion === REMIX_MATCH_VERSION &&
      Boolean(look.coverUri) &&
      Array.isArray(look.pieces) &&
      look.pieces.length >= 2 &&
      look.pieces.every((piece) => Boolean(piece.imageUri)),
  );
}

export function filterRemixLooks(filter: RemixFilter, looks: RemixLook[]) {
  if (filter === 'All') return looks;
  return looks.filter((look) => look.occasion === filter);
}
