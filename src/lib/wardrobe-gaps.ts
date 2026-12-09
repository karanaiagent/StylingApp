import {
  colorsMatch,
  type ColorFamily,
  type PieceCategory,
} from '@/lib/outfit-analysis';
import { COLOR_HEX, type WardrobeItem } from '@/lib/wardrobe-items';

export type GapReason = {
  title: string;
  body: string;
};

export type WardrobeGap = {
  id: string;
  name: string;
  category: PieceCategory;
  colorName: string;
  colorHex: string;
  colorFamily: ColorFamily;
  unlocksCount: number;
  reasons: GapReason[];
  exampleItemIds: string[];
  tags: string[];
};

type PaletteColor = { name: string; hex: string };

const GAP_BLUEPRINTS: {
  category: PieceCategory;
  name: (colorName: string) => string;
  tags: string[];
  polishBody: string;
  seasonBody: string;
}[] = [
  {
    category: 'outerwear',
    name: (c) => `${c} Tailored Blazer`,
    tags: ['Versatile', 'Workwear', 'Timeless'],
    polishBody: 'Adds polish to casual looks and elevates basics you already own.',
    seasonBody: 'Works across all seasons as a light structured layer.',
  },
  {
    category: 'shoes',
    name: (c) => `${c} Everyday Shoes`,
    tags: ['Versatile', 'Everyday', 'Finishing'],
    polishBody: 'Finishes incomplete looks that currently stop at the hem.',
    seasonBody: 'A neutral pair carries from weekday to weekend.',
  },
  {
    category: 'bag',
    name: (c) => `${c} Structured Bag`,
    tags: ['Workwear', 'Practical', 'Timeless'],
    polishBody: 'Gives unfinished outfits a deliberate, carried-through style.',
    seasonBody: 'One bag bridges office, travel and evening plans.',
  },
  {
    category: 'dress',
    name: (c) => `${c} Easy Dress`,
    tags: ['Date Night', 'Effortless', 'Evening'],
    polishBody: 'Opens one-piece formulas when separates feel repetitive.',
    seasonBody: 'Dress + shoes unlocks warm-weather and evening formulas.',
  },
  {
    category: 'top',
    name: (c) => `${c} Soft Knit`,
    tags: ['Layering', 'Casual', 'Versatile'],
    polishBody: 'Refreshes bottoms and outerwear you already wear often.',
    seasonBody: 'A new top multiplies looks without buying full outfits.',
  },
  {
    category: 'jewellery',
    name: (c) => `${c} Accent Jewellery`,
    tags: ['Finishing', 'Metal Match', 'Detail'],
    polishBody: 'Adds a finishing note that ties colour stories together.',
    seasonBody: 'Small metal accents work year-round with neutrals.',
  },
];

const FAMILY_FROM_HEX: { family: ColorFamily; hex: string }[] = [
  { family: 'ivory', hex: '#F5F0E8' },
  { family: 'cream', hex: '#F3EEE7' },
  { family: 'camel', hex: '#C4A574' },
  { family: 'taupe', hex: '#8A7E74' },
  { family: 'black', hex: '#1C1A18' },
  { family: 'navy', hex: '#2C3A4F' },
  { family: 'charcoal', hex: '#4A4642' },
  { family: 'gold', hex: '#D4A017' },
  { family: 'red', hex: '#B33A3A' },
];

function nearestFamily(hex: string): ColorFamily {
  const clean = hex.replace('#', '').toLowerCase();
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  let best: ColorFamily = 'taupe';
  let bestDist = Infinity;
  for (const row of FAMILY_FROM_HEX) {
    const h = row.hex.replace('#', '');
    const rr = parseInt(h.slice(0, 2), 16);
    const gg = parseInt(h.slice(2, 4), 16);
    const bb = parseInt(h.slice(4, 6), 16);
    const dist = (r - rr) ** 2 + (g - gg) ** 2 + (b - bb) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = row.family;
    }
  }
  return best;
}

function countByCategory(items: WardrobeItem[]) {
  const counts: Partial<Record<PieceCategory, number>> = {};
  for (const item of items) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}

/** How many new pairings this gap would create with the current closet. */
export function countUnlockCombinations(
  category: PieceCategory,
  color: ColorFamily,
  items: WardrobeItem[],
): { unlocks: number; exampleIds: string[] } {
  const match = items.filter((item) => colorsMatch(color, item.color));
  const by = (cat: PieceCategory) => match.filter((i) => i.category === cat);
  const tops = by('top');
  const bottoms = by('bottom');
  const outer = by('outerwear');
  const dresses = by('dress');
  const shoes = by('shoes');
  const bags = by('bag');
  const jewellery = by('jewellery');
  const exampleIds: string[] = [];

  const takeExamples = (...lists: WardrobeItem[][]) => {
    for (const list of lists) {
      if (list[0]) exampleIds.push(list[0].id);
      if (exampleIds.length >= 3) break;
    }
  };

  let unlocks = 0;
  switch (category) {
    case 'outerwear':
      unlocks = Math.max(bottoms.length, 1) * Math.max(tops.length + dresses.length, 1);
      unlocks += shoes.length + bags.length;
      takeExamples(tops, bottoms, shoes);
      break;
    case 'shoes':
      unlocks =
        tops.length * bottoms.length +
        dresses.length * Math.max(outer.length, 1) +
        Math.max(outer.length * bottoms.length, 0);
      takeExamples(tops, bottoms, dresses);
      break;
    case 'bag':
      unlocks = tops.length * bottoms.length + dresses.length + outer.length;
      takeExamples(tops, bottoms, outer);
      break;
    case 'dress':
      unlocks = Math.max(shoes.length, 1) * Math.max(jewellery.length + bags.length + outer.length, 1);
      takeExamples(shoes, bags, jewellery);
      break;
    case 'top':
      unlocks = bottoms.length * Math.max(shoes.length + bags.length + outer.length, 1);
      takeExamples(bottoms, shoes, outer);
      break;
    case 'jewellery':
      unlocks = tops.length + dresses.length + outer.length;
      takeExamples(tops, dresses, outer);
      break;
    case 'bottom':
      unlocks = tops.length * Math.max(shoes.length + outer.length, 1);
      takeExamples(tops, shoes, outer);
      break;
    default:
      unlocks = match.length;
  }

  return { unlocks: Math.max(unlocks, match.length > 0 ? 2 : 0), exampleIds };
}

function scarcityScore(category: PieceCategory, counts: Partial<Record<PieceCategory, number>>) {
  const n = counts[category] ?? 0;
  // Prefer categories the closet is thin on.
  return Math.max(0, 4 - n);
}

/**
 * Identify up to 3 missing pieces that unlock the most new combinations
 * with the user's real wardrobe + palette.
 */
export function computeWardrobeGaps(
  items: WardrobeItem[],
  palette: PaletteColor[] = [],
  limit = 3,
): WardrobeGap[] {
  const counts = countByCategory(items);
  const paletteColors =
    palette.length > 0
      ? palette
      : [
          { name: 'Warm Ivory', hex: '#F5F4ED' },
          { name: 'Camel', hex: COLOR_HEX.camel },
          { name: 'Taupe', hex: COLOR_HEX.taupe },
        ];

  const candidates: WardrobeGap[] = [];

  paletteColors.slice(0, 4).forEach((swatch, paletteIndex) => {
    const colorFamily = nearestFamily(swatch.hex);
    GAP_BLUEPRINTS.forEach((blueprint, blueprintIndex) => {
      const scarcity = scarcityScore(blueprint.category, counts);
      if (scarcity <= 0 && (counts[blueprint.category] ?? 0) >= 3) return;

      const { unlocks, exampleIds } = countUnlockCombinations(
        blueprint.category,
        colorFamily,
        items,
      );
      if (unlocks < 2) return;

      const score = unlocks * 10 + scarcity * 25 - paletteIndex - blueprintIndex;
      const name = blueprint.name(swatch.name);
      candidates.push({
        id: `gap-${blueprint.category}-${colorFamily}-${paletteIndex}`,
        name,
        category: blueprint.category,
        colorName: swatch.name,
        colorHex: swatch.hex,
        colorFamily,
        unlocksCount: unlocks,
        reasons: [
          {
            title: `Completes ${unlocks} more outfits`,
            body: `Pairs with pieces you already own to create ${unlocks} new combinations.`,
          },
          {
            title: 'Adds polish to casual looks',
            body: blueprint.polishBody,
          },
          {
            title: 'Works across all seasons',
            body: blueprint.seasonBody,
          },
        ],
        exampleItemIds: exampleIds,
        tags: blueprint.tags,
      });
      void score;
    });
  });

  // Rank by unlocks then scarcity, unique by category.
  const ranked = candidates.sort((a, b) => b.unlocksCount - a.unlocksCount);
  const seen = new Set<PieceCategory>();
  const gaps: WardrobeGap[] = [];
  for (const gap of ranked) {
    if (seen.has(gap.category)) continue;
    seen.add(gap.category);
    gaps.push(gap);
    if (gaps.length >= limit) break;
  }

  // If closet is empty-ish, still suggest a starter blazer from palette.
  if (!gaps.length) {
    const swatch = paletteColors[0]!;
    const colorFamily = nearestFamily(swatch.hex);
    gaps.push({
      id: `gap-outerwear-${colorFamily}-starter`,
      name: `${swatch.name} Tailored Blazer`,
      category: 'outerwear',
      colorName: swatch.name,
      colorHex: swatch.hex,
      colorFamily,
      unlocksCount: 4,
      reasons: [
        {
          title: 'Completes 4 more outfits',
          body: 'A structured layer turns separates into finished looks.',
        },
        {
          title: 'Adds polish to casual looks',
          body: 'Instantly elevates jeans, trousers and simple knits.',
        },
        {
          title: 'Works across all seasons',
          body: 'Light enough for transitional weather and evenings.',
        },
      ],
      exampleItemIds: items.slice(0, 3).map((i) => i.id),
      tags: ['Versatile', 'Workwear', 'Timeless'],
    });
  }

  return gaps;
}
