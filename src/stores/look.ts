import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  BASIC_DAILY_LIMIT,
  type DailyLook,
  isValidLook,
  localDateKey,
} from '@/data/mock-looks';
import {
  isDemoDailyLook,
  isPinnedRemixLook,
  pickAlternateFromOutfits,
  pickDailyFromOutfits,
  pickOccasionFromOutfits,
  remixLookToDailyLook,
} from '@/lib/daily-look-from-closet';
import type { RemixLook } from '@/lib/remix-engine';
import {
  canonicalSaveIdForDailyLook,
  migrateLegacySaveId,
  snapshotFromDailyLook,
} from '@/lib/saved-looks';
import { EMPTY_STYLE_PREFS, type StylePrefs } from '@/lib/style-prefs';
import { resolveTodayHeroUri } from '@/lib/today-look-uri';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';

function readStylePrefs(): StylePrefs {
  try {
    const state = useOnboardingStore.getState();
    return {
      bodyShape: state.bodyShape,
      dressCodes: state.dressCodes,
      styleVibes: state.styleVibes,
      favoriteColorHexes: state.favoriteColorHexes,
    };
  } catch {
    return EMPTY_STYLE_PREFS;
  }
}

export type GenerateMode = 'daily' | 'alternate' | 'occasion';

export type LookErrorCode = 'LIMIT' | 'WARDROBE_TOO_SMALL' | 'NETWORK';

type LookState = {
  todayLook: DailyLook | null;
  alternateLook: DailyLook | null;
  /** @deprecated migrated into wardrobe.savedLookIds — kept only for rehydrate merge */
  savedLookIds: string[];
  excludedLookIds: string[];
  suggestionsUsed: number;
  usageDate: string;
  plan: 'basic' | 'pro';
  hasHydrated: boolean;
  isGenerating: boolean;
  error: LookErrorCode | null;
  setHasHydrated: (value: boolean) => void;
  ensureTodayLook: () => Promise<DailyLook>;
  setTodayFromRemix: (remix: RemixLook) => DailyLook | null;
  generateLook: (
    mode: GenerateMode,
    opts?: { occasion?: string },
  ) => Promise<{ ok: true; look: DailyLook } | { ok: false; code: LookErrorCode }>;
  acceptAlternate: () => void;
  markWorn: (lookId?: string) => void;
  /** Hearts Today’s Look into the shared Saved list (wardrobe). */
  toggleSave: (look?: DailyLook | null) => void;
  isSaved: (look?: DailyLook | null) => boolean;
  clearError: () => void;
  remainingSuggestions: () => number | null;
  isPro: () => boolean;
  setPlan: (plan: 'basic' | 'pro') => void;
  resetSession: () => void;
};

function delay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resetUsageIfNeeded(state: LookState) {
  const today = localDateKey();
  if (state.usageDate !== today) {
    return { suggestionsUsed: 0, usageDate: today };
  }
  return null;
}

function wardrobeOutfits() {
  return useWardrobeStore.getState().outfits.filter((o) => Boolean(o.uri || o.id));
}

export const useLookStore = create<LookState>()(
  persist(
    (set, get) => ({
      todayLook: null,
      alternateLook: null,
      savedLookIds: [],
      excludedLookIds: [],
      suggestionsUsed: 0,
      usageDate: localDateKey(),
      plan: 'basic',
      hasHydrated: false,
      isGenerating: false,
      error: null,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      remainingSuggestions: () => {
        const state = get();
        if (state.plan === 'pro') return null;
        const reset = resetUsageIfNeeded(state);
        const used = reset ? 0 : state.suggestionsUsed;
        return Math.max(0, BASIC_DAILY_LIMIT - used);
      },

      clearError: () => set({ error: null }),

      isPro: () => get().plan === 'pro',

      setPlan: (plan) => set({ plan }),

      resetSession: () =>
        set({
          todayLook: null,
          alternateLook: null,
          savedLookIds: [],
          excludedLookIds: [],
          suggestionsUsed: 0,
          usageDate: localDateKey(),
          plan: 'basic',
          isGenerating: false,
          error: null,
        }),

      isSaved: (look) => {
        if (!look) return false;
        return useWardrobeStore.getState().isLookSaved(canonicalSaveIdForDailyLook(look));
      },

      toggleSave: (look) => {
        if (!look) return;
        const id = canonicalSaveIdForDailyLook(look);
        const snapshot = snapshotFromDailyLook(look);
        useWardrobeStore.getState().toggleSaveLook(id, snapshot);
        // Clear deprecated local list so we don't re-merge stale toggles.
        set({
          savedLookIds: get().savedLookIds.filter(
            (row) => migrateLegacySaveId(row) !== id && row !== look.id,
          ),
        });
      },

      setTodayFromRemix: (remix) => {
        const outfits = wardrobeOutfits();
        const look = remixLookToDailyLook(remix, outfits, 'daily');
        if (!look || !isPinnedRemixLook(look)) return null;
        set({
          todayLook: look,
          alternateLook: null,
          // Do not exclude remix seed from daily pool using remix id as outfit id.
          excludedLookIds: get().excludedLookIds,
          error: null,
        });
        return look;
      },

      ensureTodayLook: async () => {
        const reset = resetUsageIfNeeded(get());
        if (reset) set(reset);

        const outfits = wardrobeOutfits();
        const existing = get().todayLook;

        // Wear Today from Looks — never replace with a different outfit.
        if (
          isPinnedRemixLook(existing) &&
          existing &&
          existing.date === localDateKey() &&
          !isDemoDailyLook(existing)
        ) {
          const remix = useWardrobeStore
            .getState()
            .remixLooks.find((row) => row.id === existing.remixId);
          if (remix) {
            const refreshed = remixLookToDailyLook(remix, outfits, existing.source);
            if (refreshed && isPinnedRemixLook(refreshed)) {
              set({ todayLook: refreshed, error: null });
              return refreshed;
            }
          }
          return existing;
        }

        // Refresh hero URI from wardrobe so Home + detail always match.
        if (
          isValidLook(existing) &&
          existing.date === localDateKey() &&
          !isDemoDailyLook(existing) &&
          existing.displayMode !== 'remix' &&
          outfits.some((o) => o.id === existing.seedId)
        ) {
          const freshUri = resolveTodayHeroUri(existing, outfits);
          if (freshUri) {
            const refreshed = { ...existing, heroImageUri: freshUri };
            if (existing.heroImageUri !== freshUri) {
              set({ todayLook: refreshed, error: null });
            }
            return refreshed;
          }
        }

        set({ isGenerating: true, error: null });
        try {
          await delay(200);
          const latestOutfits = wardrobeOutfits();
          if (!latestOutfits.length) {
            set({ isGenerating: false, error: 'WARDROBE_TOO_SMALL', todayLook: null });
            throw new Error('WARDROBE_TOO_SMALL');
          }

          const look = pickDailyFromOutfits(
            latestOutfits,
            get().excludedLookIds,
            readStylePrefs(),
          );
          const freshUri = resolveTodayHeroUri(look, latestOutfits);
          if (!look || !freshUri) {
            set({ isGenerating: false, error: 'WARDROBE_TOO_SMALL' });
            throw new Error('WARDROBE_TOO_SMALL');
          }

          const withHero = { ...look, heroImageUri: freshUri };
          set({
            todayLook: withHero,
            excludedLookIds: Array.from(new Set([...get().excludedLookIds, withHero.seedId])),
            isGenerating: false,
            error: null,
          });
          return withHero;
        } catch (error) {
          if (get().error !== 'WARDROBE_TOO_SMALL') {
            set({ isGenerating: false, error: 'NETWORK' });
          } else {
            set({ isGenerating: false });
          }
          throw error instanceof Error ? error : new Error('NETWORK');
        }
      },

      generateLook: async (mode, opts) => {
        const reset = resetUsageIfNeeded(get());
        if (reset) set(reset);

        const state = get();
        const countsTowardLimit = mode === 'alternate' || mode === 'occasion';

        if (countsTowardLimit && state.plan === 'basic' && state.suggestionsUsed >= BASIC_DAILY_LIMIT) {
          set({ error: 'LIMIT' });
          return { ok: false as const, code: 'LIMIT' as const };
        }

        set({ isGenerating: true, error: null });
        try {
          await delay(250);
          const outfits = wardrobeOutfits();
          if (!outfits.length) {
            set({ isGenerating: false, error: 'WARDROBE_TOO_SMALL' });
            return { ok: false as const, code: 'WARDROBE_TOO_SMALL' as const };
          }

          const exclude = [
            ...state.excludedLookIds,
            state.todayLook?.seedId,
            state.alternateLook?.seedId,
          ].filter((id): id is string => Boolean(id));

          const prefs = readStylePrefs();
          let look: DailyLook | null = null;
          if (mode === 'alternate') {
            look = pickAlternateFromOutfits(outfits, exclude, prefs);
          } else if (mode === 'occasion') {
            // Occasion must pick the best fit — don't skip the top match just because
            // it is already today's look.
            look = pickOccasionFromOutfits(
              outfits,
              opts?.occasion ?? 'Job Interview',
              [],
              prefs,
            );
          } else {
            look = pickDailyFromOutfits(outfits, exclude, prefs);
          }

          const freshUri = resolveTodayHeroUri(look, outfits);
          if (!look || !freshUri) {
            set({ isGenerating: false, error: 'WARDROBE_TOO_SMALL' });
            return { ok: false as const, code: 'WARDROBE_TOO_SMALL' as const };
          }

          const withHero = { ...look, heroImageUri: freshUri };
          const nextExcluded = Array.from(new Set([...exclude, withHero.seedId, withHero.id]));
          const suggestionsUsed = countsTowardLimit
            ? state.suggestionsUsed + 1
            : state.suggestionsUsed;

          // Occasion + daily always become Today's Look so Home and detail stay in sync.
          if (mode === 'alternate') {
            set({
              alternateLook: withHero,
              todayLook: withHero,
              excludedLookIds: nextExcluded,
              suggestionsUsed,
              usageDate: localDateKey(),
              isGenerating: false,
            });
          } else {
            set({
              todayLook: {
                ...withHero,
                occasion: opts?.occasion || withHero.occasion,
              },
              alternateLook: null,
              excludedLookIds: nextExcluded,
              suggestionsUsed,
              usageDate: localDateKey(),
              isGenerating: false,
            });
          }

          return { ok: true as const, look: withHero };
        } catch {
          set({ isGenerating: false, error: 'NETWORK' });
          return { ok: false as const, code: 'NETWORK' as const };
        }
      },

      acceptAlternate: () => {
        const alternate = get().alternateLook;
        if (!alternate) return;
        set({
          todayLook: { ...alternate, status: 'suggested', source: 'alternate' },
          alternateLook: null,
        });
      },

      markWorn: (lookId) => {
        const today = get().todayLook;
        if (!today) return;
        if (lookId && today.id !== lookId) return;
        set({ todayLook: { ...today, status: 'worn' } });
      },
    }),
    {
      name: 'stylemuse-look-v6',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        todayLook: state.todayLook,
        // Kept briefly so older installs can merge into wardrobe once.
        savedLookIds: state.savedLookIds,
        excludedLookIds: state.excludedLookIds,
        suggestionsUsed: state.suggestionsUsed,
        usageDate: state.usageDate,
        plan: state.plan,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (!error && state?.todayLook) {
          const look = state.todayLook as DailyLook;
          const pinnedOk =
            look.displayMode === 'remix' && look.liveItems && look.liveItems.length > 0;
          if (
            !isValidLook(look) ||
            isDemoDailyLook(look) ||
            (!look.heroImageUri && !pinnedOk)
          ) {
            useLookStore.setState({ todayLook: null });
          }
        }
        if (!error && state?.alternateLook) {
          const look = state.alternateLook as DailyLook;
          if (!isValidLook(look) || isDemoDailyLook(look) || !look.heroImageUri) {
            useLookStore.setState({ alternateLook: null });
          }
        }
        // One-time merge: look-store hearts → shared wardrobe Saved list.
        const legacyIds = state?.savedLookIds ?? [];
        if (legacyIds.length) {
          useWardrobeStore.getState().mergeSavedLookIds(legacyIds);
          useLookStore.setState({ savedLookIds: [] });
        }
        useLookStore.setState({ hasHydrated: true });
      },
    },
  ),
);
