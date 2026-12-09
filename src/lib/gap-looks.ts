import {
  colorsMatch,
  type AnalyzedPiece,
  type PieceCategory,
} from '@/lib/outfit-analysis';
import type { WardrobeItem } from '@/lib/wardrobe-items';

export type GapLookPreview = {
  id: string;
  caption: string;
  occasion: string;
  pieceIds: string[];
  imageUris: string[];
};

const CAPTIONS = [
  { caption: 'CASUAL CHIC', occasion: 'Casual', want: ['top', 'bottom', 'shoes'] as PieceCategory[] },
  { caption: 'DATE NIGHT', occasion: 'Date', want: ['dress', 'shoes', 'jewellery'] as PieceCategory[] },
  { caption: 'WORK READY', occasion: 'Work', want: ['outerwear', 'top', 'bottom'] as PieceCategory[] },
  { caption: 'WEEKEND EASY', occasion: 'Weekend', want: ['top', 'bottom', 'bag'] as PieceCategory[] },
];

/**
 * Build up to 4 look previews that include the newly purchased item
 * paired with colour-compatible pieces already in the closet.
 */
export function buildLooksAroundItem(
  hero: WardrobeItem,
  closet: WardrobeItem[],
  count = 4,
): GapLookPreview[] {
  const others = closet.filter(
    (item) => item.id !== hero.id && colorsMatch(hero.color, item.color),
  );
  const pool = others.length ? others : closet.filter((item) => item.id !== hero.id);

  const looks: GapLookPreview[] = [];
  for (let i = 0; i < CAPTIONS.length && looks.length < count; i += 1) {
    const template = CAPTIONS[i]!;
    const picked: WardrobeItem[] = [hero];
    const used = new Set([hero.id]);

    for (const category of template.want) {
      if (hero.category === category) continue;
      const candidate =
        pool.find((item) => item.category === category && !used.has(item.id)) ||
        pool.find((item) => !used.has(item.id) && item.category !== hero.category);
      if (candidate) {
        picked.push(candidate);
        used.add(candidate.id);
      }
    }

    // Need at least hero + one partner.
    if (picked.length < 2) {
      const filler = pool.find((item) => !used.has(item.id));
      if (filler) picked.push(filler);
    }
    if (picked.length < 2) continue;

    looks.push({
      id: `gap-look-${hero.id}-${i}`,
      caption: template.caption,
      occasion: template.occasion,
      pieceIds: picked.map((p) => p.id),
      imageUris: picked.map((p) => p.imageUri).filter(Boolean),
    });
  }

  return looks;
}

export function wardrobeItemAsPiece(item: WardrobeItem): AnalyzedPiece {
  return {
    id: item.id,
    outfitId: item.outfitId,
    imageUri: item.imageUri,
    category: item.category,
    label: item.label,
    color: item.color,
    style: (item.style as AnalyzedPiece['style']) || 'smart',
    focus: item.focus,
    occasions: {
      Casual: 0.7,
      Work: 0.7,
      Date: 0.6,
      Weekend: 0.7,
    },
  };
}
