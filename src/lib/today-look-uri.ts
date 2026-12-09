import type { DailyLook } from '@/data/mock-looks';
import {
  getWardrobeImageUri,
  isWardrobeImageRef,
  resolveOutfitRenderUri,
} from '@/lib/wardrobe-image-store';
import type { UploadedOutfit } from '@/stores/wardrobe';

/** True when expo-image / RN Image can actually paint this URI. */
export function isRenderableImageUri(uri?: string | null): uri is string {
  if (!uri) return false;
  if (isWardrobeImageRef(uri)) return false;
  if (uri.startsWith('data:')) return false;
  return (
    uri.startsWith('blob:') ||
    uri.startsWith('file:') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('content:') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library:')
  );
}

/**
 * Always resolve Today's Look hero from the wardrobe outfit id (seedId).
 * Home and View Full Look must call this so they show the same photo.
 */
export function resolveTodayHeroUri(
  look: DailyLook | null | undefined,
  outfits: UploadedOutfit[],
): string | undefined {
  if (!outfits.length) return undefined;

  const preferredId = look?.seedId;
  const outfit =
    (preferredId ? outfits.find((row) => row.id === preferredId) : undefined) ||
    outfits[0];
  if (!outfit) return undefined;

  const candidates = [
    resolveOutfitRenderUri(outfit.id, outfit.uri),
    getWardrobeImageUri(outfit.id),
    outfit.uri,
    look?.heroImageUri,
  ];

  for (const candidate of candidates) {
    if (isRenderableImageUri(candidate)) return candidate;
  }
  return undefined;
}

/** Pick the outfit that backs Today's Look (same for Home + detail). */
export function resolveTodayOutfit(
  look: DailyLook | null | undefined,
  outfits: UploadedOutfit[],
): UploadedOutfit | undefined {
  if (!outfits.length) return undefined;
  const preferredId = look?.seedId;
  return (
    (preferredId ? outfits.find((row) => row.id === preferredId) : undefined) ||
    outfits[0]
  );
}
