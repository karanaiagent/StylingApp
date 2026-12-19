import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CompareSuggestion, DetectedLogItem } from '@/data/mock-daily-log';
import { localDateKey } from '@/data/mock-looks';
import {
  buildJournalCompare,
  buildWoreDescription,
  detectJournalItems,
} from '@/lib/journal-detect';
import {
  hydrateWardrobeImages,
  isWardrobeImageRef,
  persistUserImage,
  resolveUserImage,
  toPersistableImageUri,
  USER_IMAGE_IDS,
  wardrobeImageRef,
} from '@/lib/wardrobe-image-store';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';

function journalWeather(): OutfitLog['weather'] {
  const location = useOnboardingStore.getState().location;
  return {
    tempC: location?.tempNow ?? location?.maxToday ?? null,
    condition:
      location?.condition ||
      location?.climateLabel ||
      (location?.city ? 'Weather unavailable' : 'Add location'),
  };
}

export type OutfitLog = {
  id: string;
  date: string; // YYYY-MM-DD
  photoUri: string;
  detectedItems: DetectedLogItem[];
  woreDescription: string;
  suggestedLookId: string | null;
  matched: boolean;
  weather: { tempC: number | null; condition: string };
  createdAt: string;
};

export type CompareCache = {
  logId: string;
  suggestion: CompareSuggestion;
};

type JournalState = {
  logs: OutfitLog[];
  streakDays: number;
  compareByLogId: Record<string, CompareSuggestion>;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  getLogById: (id: string) => OutfitLog | undefined;
  getLogByDate: (date: string) => OutfitLog | undefined;
  getLogsForMonth: (year: number, monthIndex: number) => OutfitLog[];
  /** Resolved photo URI for UI. */
  logPhotoUri: (log: OutfitLog) => string;
  upsertDailyLog: (photoUri: string, date?: string) => Promise<OutfitLog>;
  ensureCompare: (logId: string) => CompareSuggestion | null;
  recomputeStreak: () => void;
  reset: () => void;
};

function formatDateLabel(dateKey: string) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y!, (m ?? 1) - 1, d ?? 1);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function consecutiveStreak(dates: string[]) {
  if (!dates.length) return 0;
  const unique = Array.from(new Set(dates)).sort();
  const today = localDateKey();
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return localDateKey(d);
  })();

  let cursor = unique.includes(today) ? today : yesterday;
  if (!unique.includes(cursor)) return 0;

  let streak = 0;
  const set = new Set(unique);
  while (set.has(cursor)) {
    streak += 1;
    const [y, m, d] = cursor.split('-').map(Number);
    const prev = new Date(y!, (m ?? 1) - 1, d ?? 1);
    prev.setDate(prev.getDate() - 1);
    cursor = localDateKey(prev);
  }
  return streak;
}

function detectedImageId(item: DetectedLogItem) {
  if (item.id.startsWith('detected-')) return item.id.slice('detected-'.length);
  return item.id;
}

function toPersistableLog(log: OutfitLog): OutfitLog {
  const photoId = USER_IMAGE_IDS.journalPhoto(log.id);
  return {
    ...log,
    photoUri: toPersistableImageUri(log.photoUri, photoId) || wardrobeImageRef(photoId),
    detectedItems: log.detectedItems.map((item) => {
      const pieceId = detectedImageId(item);
      return {
        ...item,
        imageUri:
          toPersistableImageUri(item.imageUri, pieceId) ||
          (item.imageUri && !isWardrobeImageRef(item.imageUri) ? item.imageUri : '') ||
          '',
        image: undefined,
      };
    }),
  };
}

function resolveLogInMemory(log: OutfitLog): OutfitLog {
  const photoId = USER_IMAGE_IDS.journalPhoto(log.id);
  return {
    ...log,
    photoUri: resolveUserImage(photoId, log.photoUri) || log.photoUri,
    detectedItems: log.detectedItems.map((item) => {
      const pieceId = detectedImageId(item);
      const imageUri =
        resolveUserImage(pieceId, item.imageUri) ||
        resolveUserImage(photoId, item.imageUri) ||
        item.imageUri;
      return { ...item, imageUri };
    }),
  };
}

export const useJournalStore = create<JournalState>()(
  persist(
    (set, get) => ({
      logs: [],
      streakDays: 0,
      compareByLogId: {},
      hasHydrated: false,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      getLogById: (id) => get().logs.find((log) => log.id === id),

      getLogByDate: (date) => get().logs.find((log) => log.date === date),

      getLogsForMonth: (year, monthIndex) =>
        get().logs.filter((log) => {
          const [y, m] = log.date.split('-').map(Number);
          return y === year && m === monthIndex + 1;
        }),

      logPhotoUri: (log) =>
        resolveUserImage(USER_IMAGE_IDS.journalPhoto(log.id), log.photoUri) || log.photoUri,

      upsertDailyLog: async (photoUri, date = localDateKey()) => {
        const existing = get().getLogByDate(date);
        const logId = existing?.id ?? `log-${date}-${Date.now()}`;
        const photoId = USER_IMAGE_IDS.journalPhoto(logId);
        const storedPhoto = await persistUserImage(photoId, photoUri);
        const renderPhoto = resolveUserImage(photoId, storedPhoto) || photoUri;

        const closet = useWardrobeStore.getState().closetItems();
        const detectedItems = await detectJournalItems(renderPhoto, closet, {
          logKey: logId,
        });
        const matched = detectedItems.some((item) => !item.isNew);

        const log: OutfitLog = {
          id: logId,
          date,
          photoUri: renderPhoto,
          detectedItems,
          woreDescription: buildWoreDescription(detectedItems),
          suggestedLookId: null,
          matched,
          weather: journalWeather(),
          createdAt: new Date().toISOString(),
        };

        const logs = existing
          ? get().logs.map((row) => (row.date === date ? log : row))
          : [...get().logs, log];

        // Drop stale suggested look so ensureCompare rebuilds from new detections.
        const compareByLogId = { ...get().compareByLogId };
        delete compareByLogId[log.id];

        set({ logs, compareByLogId });
        get().recomputeStreak();
        return log;
      },

      ensureCompare: (logId) => {
        const cached = get().compareByLogId[logId];
        if (cached?.itemIds?.length) return cached;
        const log = get().getLogById(logId);
        if (!log) return null;

        const closet = useWardrobeStore.getState().closetItems();
        const suggestion = buildJournalCompare(
          log.detectedItems,
          closet,
          formatDateLabel(log.date),
        );

        set({
          compareByLogId: { ...get().compareByLogId, [logId]: suggestion },
          logs: get().logs.map((row) =>
            row.id === logId
              ? {
                  ...row,
                  suggestedLookId: `compare-${logId}`,
                  matched: row.matched || suggestion.itemIds.length > 0,
                }
              : row,
          ),
        });
        return suggestion;
      },

      recomputeStreak: () => {
        const streakDays = consecutiveStreak(get().logs.map((log) => log.date));
        set({ streakDays });
      },

      reset: () =>
        set({
          logs: [],
          streakDays: 0,
          compareByLogId: {},
        }),
    }),
    {
      name: 'stylemuse-journal-v3',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        logs: state.logs.map(toPersistableLog),
        streakDays: state.streakDays,
        compareByLogId: Object.fromEntries(
          Object.entries(state.compareByLogId).map(([logId, suggestion]) => {
            const imagesById = suggestion.imagesById
              ? Object.fromEntries(
                  Object.entries(suggestion.imagesById).map(([itemId, uri]) => [
                    itemId,
                    toPersistableImageUri(uri, itemId) || uri,
                  ]),
                )
              : undefined;
            return [logId, { ...suggestion, imagesById }];
          }),
        ),
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          useJournalStore.setState({ hasHydrated: true });
          return;
        }

        void (async () => {
          const current = useJournalStore.getState();
          const entries: { id: string; uri: string }[] = [];

          for (const log of current.logs) {
            const photoId = USER_IMAGE_IDS.journalPhoto(log.id);
            if (log.photoUri) entries.push({ id: photoId, uri: log.photoUri });
            for (const item of log.detectedItems) {
              if (item.imageUri) {
                entries.push({ id: detectedImageId(item), uri: item.imageUri });
              }
            }
          }

          for (const suggestion of Object.values(current.compareByLogId)) {
            for (const [itemId, uri] of Object.entries(suggestion.imagesById ?? {})) {
              if (uri) entries.push({ id: itemId, uri });
            }
          }

          if (entries.length) await hydrateWardrobeImages(entries);

          const logs = current.logs.map(resolveLogInMemory);
          const compareByLogId = Object.fromEntries(
            Object.entries(current.compareByLogId).map(([logId, suggestion]) => {
              const imagesById = suggestion.imagesById
                ? Object.fromEntries(
                    Object.entries(suggestion.imagesById).map(([itemId, uri]) => [
                      itemId,
                      resolveUserImage(itemId, uri) || uri,
                    ]),
                  )
                : undefined;
              return [logId, { ...suggestion, imagesById }];
            }),
          );

          useJournalStore.setState({ logs, compareByLogId, hasHydrated: true });
        })();
      },
    },
  ),
);
