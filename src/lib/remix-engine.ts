import { REMIX_LOOK_COUNT } from '@/lib/constants';
import {
  CORE_CATEGORIES,
  OCCASION_CATEGORY_FIT,
  colorsMatch,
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
  /** v6 = body-zone crops + closet pieces (including manual items). */
  matchVersion: 6;
};

type SlotNeed = PieceCategory | PieceCategory[];

type RemixLookTemplate = {
  title: string;
  description: string;
  occasion: RemixOccasion;
  slots: SlotNeed[];
};

export const REMIX_LOOK_TEMPLATES: RemixLookTemplate[] = [
  {
    title: 'Quiet Luxury',
    description: 'A new everyday formula mixed from separate pieces in your closet.',
    occasion: 'Casual',
    slots: ['outerwear', 'top', 'bottom', 'bag'],
  },
  {
    title: 'Urban Minimal',
    description: 'Clean city styling — pants from one upload, top and shoes from others.',
    occasion: 'Casual',
    slots: ['top', 'bottom', 'shoes'],
  },
  {
    title: 'Weekend Ease',
    description: 'Soft weekend mix across tops, pants, sneakers and a bag you already own.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'shoes', 'bag'],
  },
  {
    title: 'Interview Poise',
    description: 'Work polish: blazer, top, trousers and shoes from different uploads.',
    occasion: 'Work',
    slots: ['outerwear', 'top', 'bottom', 'shoes'],
  },
  {
    title: 'Date Soft',
    description: 'Romantic remix coordinated from dressier pieces in your wardrobe.',
    occasion: 'Date',
    slots: [['dress', 'top'], 'bottom', 'shoes', 'jewellery'],
  },
  {
    title: 'Boardroom Calm',
    description: 'Meeting-ready neutrals matched item-by-item from your uploads.',
    occasion: 'Work',
    slots: ['outerwear', 'bottom', 'bag', 'shoes'],
  },
  {
    title: 'Evening Ease',
    description: 'Night pairing built by matching colours across separate uploads.',
    occasion: 'Date',
    slots: [['dress', 'top'], 'bottom', 'shoes', 'jewellery'],
  },
  {
    title: 'Coffee Walk',
    description: 'Easy weekend layers: new shirt + pants + shoes combination.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'shoes'],
  },
  {
    title: 'Client Day',
    description: 'Presentation filter — outerwear, top, trousers and bag recombined.',
    occasion: 'Work',
    slots: ['outerwear', 'top', 'bottom', 'bag'],
  },
  {
    title: 'Gallery Night',
    description: 'Elevated date styling via complementary pieces from multiple outfits.',
    occasion: 'Date',
    slots: [['dress', 'top'], 'bottom', 'bag', 'jewellery'],
  },
  {
    title: 'Soft Commute',
    description: 'Comfortable work remix with structure from separate closet sources.',
    occasion: 'Work',
    slots: ['top', 'bottom', 'shoes', 'bag'],
  },
  {
    title: 'Brunch Neutrals',
    description: 'Casual warmth mixed from tops, pants, bags and jewellery you uploaded.',
    occasion: 'Casual',
    slots: ['top', 'bottom', 'bag', 'jewellery'],
  },
  {
    title: 'Dinner Date',
    description: 'Evening filter over pieces drawn from different wardrobe photos.',
    occasion: 'Date',
    slots: [['dress', 'top'], 'bottom', 'shoes', 'bag'],
  },
  {
    title: 'Travel Light',
    description: 'Weekend travel mixes that reuse versatile items in a new layout.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'outerwear', 'bag'],
  },
  {
    title: 'Studio Focus',
    description: 'Creative-work polish: outerwear + top + pants + shoes recombined.',
    occasion: 'Work',
    slots: ['outerwear', 'top', 'bottom', 'shoes'],
  },
  {
    title: 'Park Afternoon',
    description: 'Relaxed weekend match with easy shoes and soft separates.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'shoes'],
  },
  {
    title: 'City Errands',
    description: 'Practical casual — each core slot filled from a different upload.',
    occasion: 'Casual',
    slots: ['top', 'bottom', 'shoes', 'bag'],
  },
  {
    title: 'After-Hours',
    description: 'Date-night transition: new top + pants + shoes + jewellery mix.',
    occasion: 'Date',
    slots: ['top', 'bottom', 'shoes', 'jewellery'],
  },
  {
    title: 'Monday Reset',
    description: 'Clean workday matches rebuilt from separate weekday uploads.',
    occasion: 'Work',
    slots: ['top', 'bottom', 'bag', 'shoes'],
  },
  {
    title: 'Golden Hour',
    description: 'Soft casual matches across neutral pieces in your closet.',
    occasion: 'Casual',
    slots: ['top', 'bottom', 'outerwear', 'jewellery'],
  },
  {
    title: 'Market Morning',
    description: 'Weekend-market ease remixed from day uploads into a fresh set.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'bag', 'shoes'],
  },
  {
    title: 'Desk to Drinks',
    description: 'Work-to-date: keep pants energy, swap top, shoes and jewellery.',
    occasion: 'Date',
    slots: ['top', 'bottom', 'shoes', 'jewellery'],
  },
  {
    title: 'Sunday Reset',
    description: 'Rest-day softness remixed with polish from different uploads.',
    occasion: 'Weekend',
    slots: ['top', 'bottom', 'shoes', 'bag'],
  },
  {
    title: 'Editorial Workday',
    description: 'Fashion-forward Work filter — cross-matched garments only.',
    occasion: 'Work',
    slots: ['outerwear', 'top', 'bottom', 'jewellery'],
  },
  {
    title: 'Everyday Grace',
    description: 'A versatile new casual base matched across your wardrobe pieces.',
    occasion: 'Casual',
    slots: ['top', 'bottom', 'shoes', 'bag'],
  },
];

type CatalogPiece = AnalyzedPiece & { outfitIndex: number };

function slotCategories(slot: SlotNeed): PieceCategory[] {
  return Array.isArray(slot) ? slot : [slot];
}

function isCore(category: PieceCategory) {
  return CORE_CATEGORIES.includes(category);
}

/** Uniqueness ignores accessory-only swaps (bag/jewellery/shoes alone). */
export function coreSignature(pieces: RemixLookPiece[]) {
  const core = pieces
    .filter((p) => isCore(p.category))
    .map((p) => `${p.category}:${p.id}`)
    .sort();
  if (core.length) return core.join('|');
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

function scorePiece(
  piece: CatalogPiece,
  occasion: RemixOccasion,
  anchor: CatalogPiece | null,
  usedPieceIds: Set<string>,
  usedOutfitIds: Set<string>,
  lookIndex: number,
  slotIndex: number,
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
) {
  if (usedPieceIds.has(piece.id)) return -Infinity;
  // One garment source photo per look — mix across different uploads.
  if (usedOutfitIds.has(piece.outfitId)) return -Infinity;

  const occasionScore = piece.occasions[occasion] ?? 0.7;
  if (occasionScore < 0.35) return -Infinity;

  const catFit = OCCASION_CATEGORY_FIT[occasion]?.[piece.category] ?? 0.55;

  let score = occasionScore * 100 + catFit * 40;
  // Soft colour/style preference — never hard-block wearable neutrals.
  if (anchor && colorsMatch(anchor.color, piece.color)) score += 35;
  if (anchor && stylesMatch(anchor.style, piece.style)) score += 30;
  else if (anchor && !isCore(piece.category)) score += 12;

  // Style DNA — body / dress code / personality / favorite colours.
  score += scoreOccasionForPrefs(occasion, prefs) * 0.55;
  score += scoreStyleForPrefs(piece.style, prefs);
  score += scoreCategoryForBody(piece.category, prefs);
  score += scoreColorForPrefs(piece.color, prefs);

  score += ((piece.outfitIndex * 7 + slotIndex * 3 + lookIndex) % 11) * 0.25;
  return score;
}

function pickForSlot(
  catalog: CatalogPiece[],
  slot: SlotNeed,
  occasion: RemixOccasion,
  selected: CatalogPiece[],
  lookIndex: number,
  slotIndex: number,
  rankOffset = 0,
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): CatalogPiece | null {
  const allowed = new Set(slotCategories(slot));
  const usedPieceIds = new Set(selected.map((p) => p.id));
  const usedOutfitIds = new Set(selected.map((p) => p.outfitId));
  const anchor = selected.find((p) => isCore(p.category)) ?? selected[0] ?? null;

  const ranked = catalog
    .filter((piece) => allowed.has(piece.category))
    .map((piece) => ({
      piece,
      score: scorePiece(
        piece,
        occasion,
        anchor,
        usedPieceIds,
        usedOutfitIds,
        lookIndex,
        slotIndex,
        prefs,
      ),
    }))
    .filter((row) => Number.isFinite(row.score))
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return null;
  // Rotate through top candidates so looks don't collapse onto the same core.
  const index = rankOffset % ranked.length;
  return ranked[index]!.piece;
}

function toRemixPiece(piece: CatalogPiece): RemixLookPiece {
  return {
    id: piece.id,
    outfitId: piece.outfitId,
    outfitIndex: piece.outfitIndex,
    label: piece.label,
    category: piece.category,
    color: piece.color,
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

const ANCHOR_OCCASIONS: RemixOccasion[] = ['Casual', 'Weekend', 'Work', 'Date'];

const ANCHOR_TITLES: Record<RemixOccasion, string[]> = {
  Casual: ['Autumn Classic', 'Urban Soft', 'Everyday Grace', 'City Neutrals'],
  Work: ['Urban Tailored', 'Boardroom Calm', 'Clean Commute', 'Desk Polish'],
  Date: ['Date Soft', 'Evening Ease', 'Night Edit', 'After-Hours'],
  Weekend: ['Weekend Linen', 'Market Morning', 'Park Afternoon', 'Sunday Ease'],
};

const ACCESSORY_SLOTS: PieceCategory[][] = [
  ['shoes', 'bag'],
  ['shoes', 'jewellery'],
  ['bag', 'jewellery'],
  ['shoes', 'bag', 'jewellery'],
  ['shoes'],
];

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
    matchVersion: 6 as const,
  });
  return true;
}

/**
 * Reuse the same jeans/trousers/skirt with different tops, shoes, bags, and
 * jewellery so users see new styling paths from clothes they already own.
 */
function buildAnchorLedLooks(
  catalog: CatalogPiece[],
  workingOutfitCount: number,
  usedCoreSignatures: Set<string>,
  pieceUsage: Map<string, number>,
  looks: RemixLook[],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
) {
  const anchors = catalog
    .filter((p) => p.category === 'bottom' || p.category === 'dress')
    .sort((a, b) => {
      const usage = (pieceUsage.get(a.id) ?? 0) - (pieceUsage.get(b.id) ?? 0);
      if (usage !== 0) return usage;
      return (
        scoreCategoryForBody(b.category, prefs) +
        scoreStyleForPrefs(b.style, prefs) +
        scoreColorForPrefs(b.color, prefs) -
        (scoreCategoryForBody(a.category, prefs) +
          scoreStyleForPrefs(a.style, prefs) +
          scoreColorForPrefs(a.color, prefs))
      );
    });

  const occasionOrder = [...ANCHOR_OCCASIONS].sort(
    (a, b) => scoreOccasionForPrefs(b, prefs) - scoreOccasionForPrefs(a, prefs),
  );

  for (let aIndex = 0; aIndex < anchors.length; aIndex += 1) {
    if (looks.length >= REMIX_LOOK_COUNT) break;
    const anchor = anchors[aIndex]!;
    const tops = catalog
      .filter(
        (p) =>
          p.category === 'top' &&
          p.outfitId !== anchor.outfitId &&
          colorsMatch(anchor.color, p.color) &&
          stylesMatch(anchor.style, p.style),
      )
      .sort((a, b) => {
        const usage = (pieceUsage.get(a.id) ?? 0) - (pieceUsage.get(b.id) ?? 0);
        if (usage !== 0) return usage;
        return (
          scoreStyleForPrefs(b.style, prefs) +
          scoreColorForPrefs(b.color, prefs) -
          (scoreStyleForPrefs(a.style, prefs) + scoreColorForPrefs(a.color, prefs))
        );
      });

    // Dresses are restyled via accessories; bottoms need a different top.
    const partnerPool: (CatalogPiece | null)[] =
      anchor.category === 'dress' ? [null] : tops.slice(0, 10);

    for (let tIndex = 0; tIndex < partnerPool.length; tIndex += 1) {
      if (looks.length >= REMIX_LOOK_COUNT) break;
      const top = partnerPool[tIndex] ?? null;
      if (anchor.category === 'bottom' && !top) continue;

      const occasion = occasionOrder[(aIndex + tIndex) % occasionOrder.length]!;
      const selected: CatalogPiece[] = top ? [top, anchor] : [anchor];
      const usedIds = new Set(selected.map((p) => p.id));
      const usedOutfits = new Set(selected.map((p) => p.outfitId));
      const accessoryNeed = ACCESSORY_SLOTS[(aIndex + tIndex) % ACCESSORY_SLOTS.length]!;

      for (const category of accessoryNeed) {
        const candidate = catalog
          .filter(
            (p) =>
              p.category === category &&
              !usedIds.has(p.id) &&
              !usedOutfits.has(p.outfitId) &&
              colorsMatch(anchor.color, p.color) &&
              (p.occasions[occasion] ?? 0) >= 0.4,
          )
          .sort((a, b) => {
            const usage = (pieceUsage.get(a.id) ?? 0) - (pieceUsage.get(b.id) ?? 0);
            if (usage !== 0) return usage;
            return (
              scoreCategoryForBody(b.category, prefs) +
              scoreColorForPrefs(b.color, prefs) -
              (scoreCategoryForBody(a.category, prefs) +
                scoreColorForPrefs(a.color, prefs))
            );
          })[0];
        if (!candidate) continue;
        selected.push(candidate);
        usedIds.add(candidate.id);
        usedOutfits.add(candidate.outfitId);
      }

      if (!isLookCompatible(selected, occasion)) continue;
      if (workingOutfitCount >= 3 && usedOutfits.size < 2) continue;

      const titlePool = ANCHOR_TITLES[occasion];
      const title = titlePool[(aIndex * 3 + tIndex) % titlePool.length]!;
      const description =
        anchor.category === 'dress'
          ? `A complete look around your ${anchor.label.replace(/\s*#\d+$/i, '')}, finished with accessories you already own.`
          : `Same ${anchor.label.replace(/\s*#\d+$/i, '')}, new combination — with ${top!.label.replace(/\s*#\d+$/i, '')} plus shoes, bags, or jewellery from other uploads.`;

      pushLook(
        looks,
        selected,
        title,
        description,
        occasion,
        usedCoreSignatures,
        pieceUsage,
      );
    }
  }
}

/**
 * Mix garments from the user's closet pieces into unique looks.
 * `extraPieces` covers single-item adds (manual wardrobe items).
 * Returns up to REMIX_LOOK_COUNT — fewer if the closet can't support more.
 */
export function generateRemixLooks(
  outfits: AnalyzedOutfit[],
  extraPieces: AnalyzedPiece[] = [],
  prefs: StylePrefs = EMPTY_STYLE_PREFS,
): RemixLook[] {
  // Product target: remix from at most 15 wardrobe photos into up to 25 looks.
  const cappedOutfits = outfits.slice(0, 15);
  const fromUploads: CatalogPiece[] = cappedOutfits.flatMap((outfit, index) =>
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
  const workingCatalog = [...fromUploads, ...fromManual];

  if (!workingCatalog.length) return [];
  const workingOutfitCount = new Set(workingCatalog.map((p) => p.outfitId)).size;

  // Prefer templates that match the user's dress codes first.
  const templates = [...REMIX_LOOK_TEMPLATES]
    .sort(
      (a, b) =>
        scoreOccasionForPrefs(b.occasion, prefs) - scoreOccasionForPrefs(a.occasion, prefs),
    )
    .slice(0, REMIX_LOOK_COUNT);
  const usedCoreSignatures = new Set<string>();
  const pieceUsage = new Map<string, number>();
  const looks: RemixLook[] = [];

  // 1) Anchor-led pass: restyle the same jeans/trousers/dress with new partners.
  buildAnchorLedLooks(
    workingCatalog,
    workingOutfitCount,
    usedCoreSignatures,
    pieceUsage,
    looks,
    prefs,
  );

  const tryBuild = (
    template: (typeof templates)[number],
    lookIndex: number,
    attempt: number,
  ): CatalogPiece[] | null => {
    const selected: CatalogPiece[] = [];
    const occasionPool = workingCatalog
      .filter((p) => (p.occasions[template.occasion] ?? 0) >= 0.45)
      .sort((a, b) => {
        const ua = pieceUsage.get(a.id) ?? 0;
        const ub = pieceUsage.get(b.id) ?? 0;
        if (ua !== ub) return ua - ub;
        const pref =
          scoreStyleForPrefs(b.style, prefs) +
          scoreCategoryForBody(b.category, prefs) +
          scoreColorForPrefs(b.color, prefs) -
          (scoreStyleForPrefs(a.style, prefs) +
            scoreCategoryForBody(a.category, prefs) +
            scoreColorForPrefs(a.color, prefs));
        if (pref !== 0) return pref;
        return (
          (b.occasions[template.occasion] ?? 0) - (a.occasions[template.occasion] ?? 0)
        );
      });
    const pool = occasionPool.length ? occasionPool : workingCatalog;
    const rotated = [
      ...pool.slice((lookIndex + attempt * 5) % pool.length),
      ...pool.slice(0, (lookIndex + attempt * 5) % pool.length),
    ];

    for (let slotIndex = 0; slotIndex < template.slots.length; slotIndex += 1) {
      const slot = template.slots[slotIndex]!;
      const required = slotCategories(slot).some(isCore);
      const picked = pickForSlot(
        rotated,
        slot,
        template.occasion,
        selected,
        lookIndex + attempt,
        slotIndex,
        slotIndex === 0 ? attempt : Math.floor(attempt / 2),
        prefs,
      );
      if (picked) selected.push(picked);
      else if (required) return null;
      // Accessories (shoes/bag/jewellery) are optional when the closet is thin.
    }

    if (!isLookCompatible(selected, template.occasion)) return null;
    const outfitsUsed = new Set(selected.map((p) => p.outfitId));
    if (workingOutfitCount >= 3 && outfitsUsed.size < 2) return null;
    const coreSig = coreSignature(selected.map(toRemixPiece));
    if (usedCoreSignatures.has(coreSig)) return null;
    return selected;
  };

  // 2) Template pass for occasion variety (work / date / weekend / casual).
  for (let lookIndex = 0; lookIndex < templates.length; lookIndex += 1) {
    if (looks.length >= REMIX_LOOK_COUNT) break;
    const template = templates[lookIndex]!;
    let selected: CatalogPiece[] | null = null;

    for (let attempt = 0; attempt < 28; attempt += 1) {
      selected = tryBuild(template, lookIndex, attempt);
      if (selected) break;
    }

    if (!selected) continue;

    pushLook(
      looks,
      selected,
      template.title,
      template.description,
      template.occasion,
      usedCoreSignatures,
      pieceUsage,
    );
  }

  // 3) Fill remaining slots by recycling templates with fresh piece offsets.
  let fillPass = 0;
  while (looks.length < REMIX_LOOK_COUNT && fillPass < REMIX_LOOK_COUNT * 6) {
    const template = templates[fillPass % templates.length]!;
    const selected = tryBuild(template, looks.length + fillPass, fillPass + 3);
    fillPass += 1;
    if (!selected) continue;

    pushLook(
      looks,
      selected,
      template.title,
      template.description,
      template.occasion,
      usedCoreSignatures,
      pieceUsage,
    );
  }

  const limited = looks.slice(0, REMIX_LOOK_COUNT);
  if (!hasMeaningfulPrefs(prefs)) return limited;

  // Surface Style-DNA matches earlier in the Looks grid.
  return [...limited].sort(
    (a, b) => scoreRemixLookForPrefs(b, prefs) - scoreRemixLookForPrefs(a, prefs),
  );
}

export function isUserBackedRemixLook(look: RemixLook | null | undefined): boolean {
  return Boolean(
    look &&
      look.matchVersion === 6 &&
      Array.isArray(look.pieces) &&
      look.pieces.length >= 2 &&
      look.pieces.every((piece) => Boolean(piece.imageUri)),
  );
}

export function filterRemixLooks(filter: RemixFilter, looks: RemixLook[]) {
  if (filter === 'All') return looks;
  return looks.filter((look) => look.occasion === filter);
}
