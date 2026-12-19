import { invokeFunction } from '@/lib/api/functions';
import type { ColorFamily, PieceCategory, StyleFamily } from '@/lib/outfit-analysis';

export type ItemTag = {
  category: PieceCategory;
  label: string;
  colorName: string;
  color: ColorFamily;
  pattern: string;
  style: StyleFamily;
  description: string;
};

type TagResponse = {
  ok?: boolean;
  tag?: ItemTag;
  retake?: boolean;
  reason?: string;
  error?: string;
};

export type TagItemResult =
  | { ok: true; tag: ItemTag }
  | { ok: false; retake: true; reason: string }
  | { ok: false; error: string };

const CATEGORIES = new Set<PieceCategory>([
  'top',
  'bottom',
  'dress',
  'outerwear',
  'shoes',
  'bag',
  'jewellery',
]);

export async function tagClothingItem(imagePath: string): Promise<TagItemResult> {
  const remote = await invokeFunction<TagResponse>('tag-outfit', {
    imagePath,
    bucket: 'outfits',
  });

  if (!remote.ok) {
    if (remote.retake) {
      return {
        ok: false,
        retake: true,
        reason: remote.reason || remote.error || 'Please upload one clothing item per photo.',
      };
    }
    return { ok: false, error: remote.error || 'Could not identify this clothing item' };
  }

  const tag = remote.data.tag;
  const colors = new Set<ColorFamily>([
    'camel',
    'ivory',
    'black',
    'taupe',
    'cream',
    'navy',
    'charcoal',
    'gold',
    'red',
  ]);
  if (!tag || !CATEGORIES.has(tag.category) || !colors.has(tag.color)) {
    return { ok: false, error: 'Could not identify this clothing item' };
  }

  return { ok: true, tag };
}
