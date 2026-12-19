import type { AnalyzedPiece, ColorFamily, PieceCategory, PieceFocus } from '@/lib/outfit-analysis';

export type WardrobeGroup = 'apparel' | 'bags_shoes' | 'jewellery';

export type WardrobeItem = {
  id: string;
  outfitId: string;
  imageUri: string;
  label: string;
  description: string;
  category: PieceCategory;
  categoryPath: string;
  color: ColorFamily;
  colors: ColorFamily[];
  colorName?: string;
  pattern?: string;
  style: string;
  material: string;
  occasion: string;
  focus: PieceFocus;
  addedAt: string;
  wornCount: number;
  lastWornAt: string | null;
  metal?: 'Gold' | 'Silver' | 'Rose Gold';
  group: WardrobeGroup;
};

export const COLOR_HEX: Record<ColorFamily, string> = {
  camel: '#C4A574',
  ivory: '#F5F0E8',
  black: '#1C1A18',
  taupe: '#8A7E74',
  cream: '#EDE4D4',
  navy: '#2C3A4F',
  charcoal: '#4A4642',
  gold: '#D4A017',
  red: '#B33A3A',
};

export const APPAREL_CATEGORIES: PieceCategory[] = ['top', 'bottom', 'dress', 'outerwear'];
export const BAGS_SHOES_CATEGORIES: PieceCategory[] = ['bag', 'shoes'];
export const JEWELLERY_CATEGORIES: PieceCategory[] = ['jewellery'];

export const APPAREL_CHIPS = ['All', 'Tops', 'Bottoms', 'Dresses', 'Activewear', 'Outerwear'] as const;
export const BAGS_SHOES_CHIPS = ['All', 'Bags', 'Shoes'] as const;
export const JEWELLERY_CHIPS = [
  'All',
  'Earrings',
  'Necklaces',
  'Rings',
  'Bracelets',
  'Watches',
] as const;

export const CATEGORY_PATH: Record<PieceCategory, string> = {
  top: 'Tops > Top',
  bottom: 'Bottoms > Trousers',
  outerwear: 'Outerwear > Blazer',
  dress: 'Dresses > Dress',
  shoes: 'Shoes > Footwear',
  bag: 'Bags > Bag',
  jewellery: 'Jewellery > Accessory',
};

export const CATEGORY_OPTIONS: { id: PieceCategory; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'dress', label: 'Dress' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'bag', label: 'Bag' },
  { id: 'jewellery', label: 'Jewellery' },
];

export const COLOR_OPTIONS: { id: ColorFamily; label: string }[] = [
  { id: 'camel', label: 'Camel' },
  { id: 'ivory', label: 'Ivory' },
  { id: 'cream', label: 'Cream' },
  { id: 'taupe', label: 'Taupe' },
  { id: 'black', label: 'Black' },
  { id: 'navy', label: 'Navy' },
  { id: 'charcoal', label: 'Charcoal' },
  { id: 'gold', label: 'Gold' },
  { id: 'red', label: 'Red' },
];

const MATERIAL_BY_CATEGORY: Record<PieceCategory, string> = {
  top: 'Cotton Blend',
  bottom: 'Wool Blend',
  outerwear: 'Wool Blend',
  dress: 'Silk Blend',
  shoes: 'Leather',
  bag: 'Leather',
  jewellery: 'Metal',
};

const DESCRIPTIONS: Record<PieceCategory, string> = {
  top: 'A versatile top that layers cleanly with the rest of your closet.',
  bottom: 'A dependable bottom that anchors everyday and work looks.',
  outerwear: 'A sharp, structured layer for any occasion.',
  dress: 'A polished one-piece option ready for day or evening.',
  shoes: 'Footwear that finishes the look without overpowering it.',
  bag: 'A practical bag that carries through work and weekend.',
  jewellery: 'A finishing accent that catches light without clutter.',
};

export function groupForCategory(category: PieceCategory): WardrobeGroup {
  if (BAGS_SHOES_CATEGORIES.includes(category)) return 'bags_shoes';
  if (JEWELLERY_CATEGORIES.includes(category)) return 'jewellery';
  return 'apparel';
}

export function pieceToWardrobeItem(
  piece: AnalyzedPiece,
  addedAt: string,
  extras?: Partial<WardrobeItem>,
): WardrobeItem {
  const primary =
    (Object.entries(piece.occasions).sort((a, b) => b[1] - a[1])[0]?.[0] as string) || 'Casual';
  const metal =
    piece.category === 'jewellery'
      ? (['Gold', 'Silver', 'Rose Gold'] as const)[
          Math.abs(piece.id.split('').reduce((n, c) => n + c.charCodeAt(0), 0)) % 3
        ]
      : undefined;

  return {
    id: piece.id,
    outfitId: piece.outfitId,
    imageUri: piece.imageUri,
    label: piece.label,
    description: DESCRIPTIONS[piece.category],
    category: piece.category,
    categoryPath: CATEGORY_PATH[piece.category],
    color: piece.color,
    colors: [piece.color],
    colorName: piece.colorName,
    pattern: piece.pattern,
    style: piece.style,
    material: MATERIAL_BY_CATEGORY[piece.category],
    occasion: primary === 'Work' ? 'Work / Formal' : primary,
    focus: piece.focus,
    addedAt,
    wornCount: 0,
    lastWornAt: null,
    metal,
    group: groupForCategory(piece.category),
    ...extras,
  };
}

export function chipMatchesItem(chip: string, item: WardrobeItem): boolean {
  if (chip === 'All') return true;
  switch (chip) {
    case 'Tops':
      return item.category === 'top';
    case 'Bottoms':
      return item.category === 'bottom';
    case 'Dresses':
      return item.category === 'dress';
    case 'Outerwear':
      return item.category === 'outerwear';
    case 'Activewear':
      return false;
    case 'Bags':
      return item.category === 'bag';
    case 'Shoes':
      return item.category === 'shoes';
    case 'Earrings':
      return /earring/i.test(item.label);
    case 'Necklaces':
      return /necklace/i.test(item.label);
    case 'Rings':
      return /ring/i.test(item.label);
    case 'Bracelets':
      return /bracelet/i.test(item.label);
    case 'Watches':
      return /watch/i.test(item.label);
    default:
      return true;
  }
}

export function emptyCopyForChip(chip: string) {
  if (chip === 'All') return 'No items here yet';
  return `No ${chip.toLowerCase()} yet`;
}
