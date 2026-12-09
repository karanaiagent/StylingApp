import { Image } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

import type { PieceCategory, PieceFocus } from '@/lib/outfit-analysis';
import { saveWardrobeImage } from '@/lib/wardrobe-image-store';

export type CropZone = {
  category: PieceCategory;
  label: string;
  focus: PieceFocus;
  /** Fractions of the source image (0–1). */
  x: number;
  y: number;
  w: number;
  h: number;
};

/**
 * Body-zone crops for a full-outfit photo.
 * These are geometric regions (upper / mid / feet), not ML detection —
 * but each piece gets its own cropped file so remix tiles are distinct garments.
 */
export function zonesForOutfitIndex(index: number): CropZone[] {
  const upper: CropZone =
    index % 2 === 0
      ? {
          category: 'top',
          label: 'Top',
          focus: 'center',
          x: 0.12,
          y: 0.06,
          w: 0.76,
          h: 0.36,
        }
      : {
          category: 'outerwear',
          label: 'Outerwear',
          focus: 'center',
          x: 0.1,
          y: 0.04,
          w: 0.8,
          h: 0.4,
        };

  const bottom: CropZone = {
    category: 'bottom',
    label: 'Bottom',
    focus: 'center',
    x: 0.14,
    y: 0.38,
    w: 0.72,
    h: 0.34,
  };

  const shoes: CropZone = {
    category: 'shoes',
    label: 'Shoes',
    focus: 'center',
    x: 0.22,
    y: 0.7,
    w: 0.56,
    h: 0.26,
  };

  // Occasional dress formula — tall mid-body crop.
  if (index % 5 === 2) {
    return [
      {
        category: 'dress',
        label: 'Dress',
        focus: 'center',
        x: 0.14,
        y: 0.08,
        w: 0.72,
        h: 0.62,
      },
      shoes,
    ];
  }

  const zones: CropZone[] = [upper, bottom, shoes];

  if (index % 3 === 0) {
    zones.push({
      category: 'bag',
      label: 'Bag',
      focus: 'center',
      x: 0.55,
      y: 0.42,
      w: 0.4,
      h: 0.3,
    });
  }

  return zones;
}

function getImageSize(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error ?? new Error('Could not read image size')),
    );
  });
}

/**
 * Crop one zone from a source outfit photo and persist it under `pieceId`.
 * Returns a renderable URI (file path or wardrobe-img ref resolved later).
 */
export async function cropAndSaveZone(
  sourceUri: string,
  zone: CropZone,
  pieceId: string,
): Promise<string> {
  try {
    const { width, height } = await getImageSize(sourceUri);
    if (!width || !height) throw new Error('Invalid image size');

    const originX = Math.max(0, Math.round(zone.x * width));
    const originY = Math.max(0, Math.round(zone.y * height));
    const cropW = Math.max(8, Math.min(Math.round(zone.w * width), width - originX));
    const cropH = Math.max(8, Math.min(Math.round(zone.h * height), height - originY));

    const saved = await ImageManipulator.manipulateAsync(
      sourceUri,
      [
        {
          crop: {
            originX,
            originY,
            width: cropW,
            height: cropH,
          },
        },
      ],
      {
        compress: 0.78,
        format: ImageManipulator.SaveFormat.JPEG,
      },
    );

    return saveWardrobeImage(pieceId, saved.uri);
  } catch {
    // Fall back to the full photo so remix still has something to show.
    return saveWardrobeImage(pieceId, sourceUri);
  }
}
