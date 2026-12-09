import type { ImageSourcePropType } from 'react-native';

import { WARDROBE_BY_ID, type WardrobeItem } from '@/data/mock-looks';
import type { ColorFamily, PieceCategory } from '@/lib/outfit-analysis';

export type AnalysisStepId = 'category' | 'color' | 'print' | 'fabric' | 'silhouette';

export type AnalysisStep = {
  id: AnalysisStepId;
  label: string;
};

export type DetectedLogItem = {
  id: string;
  wardrobeItemId: string;
  name: string;
  caption: string;
  isNew: boolean;
  /** Crop or closet URI — persisted; prefer over legacy `image`. */
  imageUri: string;
  /** @deprecated Kept for old persisted logs only. */
  image?: ImageSourcePropType;
  category?: PieceCategory;
  color?: ColorFamily;
};

export type CompareSuggestion = {
  title: string;
  description: string;
  subtitle: string;
  insightTitle: string;
  insightBody: string;
  itemIds: string[];
  moreLikeThisIds: string[];
  coverItems: string[];
  /** Closet / crop URIs keyed by item id (journal hybrid suggestions). */
  imagesById?: Record<string, string>;
  labelsById?: Record<string, string>;
};

export const ANALYSIS_STEPS: AnalysisStep[] = [
  { id: 'category', label: 'Category' },
  { id: 'color', label: 'Color' },
  { id: 'print', label: 'Print' },
  { id: 'fabric', label: 'Fabric' },
  { id: 'silhouette', label: 'Silhouette' },
];

/** @deprecated Use detectJournalItems from `@/lib/journal-detect`. */
export function mockDetectItems(): DetectedLogItem[] {
  return [];
}

/** @deprecated Use buildWoreDescription from `@/lib/journal-detect`. */
export function mockWoreDescription() {
  return 'Outfit logged from today’s photo.';
}

/** @deprecated Use buildJournalCompare from `@/lib/journal-detect`. */
export function mockCompareSuggestion(dateLabel: string): CompareSuggestion {
  return {
    title: 'A refined take on today’s look',
    description: 'A closet-aware remix inspired by what you logged.',
    subtitle: `A refined take on your ${dateLabel} look with pieces from your wardrobe.`,
    insightTitle: 'Pieces from your closet',
    insightBody: 'Open this log again after logging a new photo to refresh the suggestion.',
    itemIds: [],
    moreLikeThisIds: [],
    coverItems: [],
  };
}

/** Resolve a detected row image for UI (URI-first, legacy require fallback). */
export function detectedItemSource(item: DetectedLogItem) {
  if (item.imageUri) return { uri: item.imageUri };
  if (item.image) return item.image;
  return undefined;
}

export function wardrobeItemsFromIds(ids: string[]): WardrobeItem[] {
  return ids
    .map((id) => WARDROBE_BY_ID[id])
    .filter((item): item is WardrobeItem => Boolean(item));
}
