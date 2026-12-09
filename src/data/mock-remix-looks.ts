import type { ImageSourcePropType } from 'react-native';

import { contentPositionForFocus } from '@/lib/outfit-analysis';
import type { RemixLook } from '@/lib/remix-engine';

export type {
  RemixFilter,
  RemixLook,
  RemixLookPiece,
  RemixOccasion,
} from '@/lib/remix-engine';

export {
  coreSignature,
  filterRemixLooks,
  generateRemixLooks,
  isUserBackedRemixLook,
  REMIX_LOOK_TEMPLATES,
} from '@/lib/remix-engine';

export const REMIX_COVERS: Record<string, ImageSourcePropType> = {
  daily: require('@/assets/images/look/hero-daily.jpg'),
  alternate: require('@/assets/images/look/hero-alternate.jpg'),
  interview: require('@/assets/images/look/hero-interview.jpg'),
  date: require('@/assets/images/look/hero-date.jpg'),
  wedding: require('@/assets/images/look/hero-wedding.jpg'),
  evening: require('@/assets/images/look/hero-evening.jpg'),
  gym: require('@/assets/images/look/hero-gym.jpg'),
  presentation: require('@/assets/images/look/hero-presentation.jpg'),
  travel: require('@/assets/images/look/hero-travel.jpg'),
  casual: require('@/assets/images/look/hero-casual.jpg'),
  weekend: require('@/assets/images/look/hero-weekend.jpg'),
  work: require('@/assets/images/look/hero-work.jpg'),
};

export const OUTFIT_SAMPLE_PHOTOS: ImageSourcePropType[] = [
  require('@/assets/images/look/outfit-sample-1.jpg'),
  require('@/assets/images/look/outfit-sample-2.jpg'),
  require('@/assets/images/look/outfit-sample-3.jpg'),
  require('@/assets/images/look/outfit-sample-4.jpg'),
  require('@/assets/images/look/outfit-sample-5.jpg'),
  require('@/assets/images/look/hero-daily.jpg'),
  require('@/assets/images/look/hero-casual.jpg'),
  require('@/assets/images/look/hero-weekend.jpg'),
  require('@/assets/images/look/hero-work.jpg'),
  require('@/assets/images/look/hero-date.jpg'),
  require('@/assets/images/look/hero-evening.jpg'),
  require('@/assets/images/look/hero-interview.jpg'),
  require('@/assets/images/look/hero-travel.jpg'),
  require('@/assets/images/look/hero-presentation.jpg'),
  require('@/assets/images/look/hero-alternate.jpg'),
];

/** Flat-lay items share the exact same piece list shown underneath. */
export function remixPiecesAsImages(look: RemixLook) {
  return look.pieces.map((piece) => ({
    id: piece.id,
    name: piece.label,
    category: piece.category as
      | 'top'
      | 'bottom'
      | 'outerwear'
      | 'dress'
      | 'shoes'
      | 'bag'
      | 'jewellery',
    colors: [piece.color],
    image: { uri: piece.imageUri },
    contentPosition: contentPositionForFocus(piece.focus),
  }));
}

export function getRemixCover(coverKey: string): ImageSourcePropType {
  return REMIX_COVERS[coverKey] ?? REMIX_COVERS.daily;
}
