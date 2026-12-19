import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  deriveStyleArchetype,
  type SkinAnalysisResult,
} from '@/data/mock-style-profile';
import {
  hydrateWardrobeImages,
  persistUserImage,
  resolveUserImage,
  toPersistableImageUri,
  USER_IMAGE_IDS,
} from '@/lib/wardrobe-image-store';

function syncProfileLater() {
  void import('@/lib/api/user-data').then((mod) => mod.syncProfileFromLocal());
}

function syncOnboardingLater() {
  void import('@/lib/api/user-data').then((mod) => mod.syncOnboardingToCloud());
}

export type OnboardingStep =
  | 'skin_intro'
  | 'capture'
  | 'review'
  | 'analyzing'
  | 'result'
  | 'confirm_tone'
  | 'palette'
  | 'metal'
  | 'body_shape'
  | 'location'
  | 'dress_code'
  | 'style_personality'
  | 'creating_dna'
  | 'dna'
  | 'done';

export type ScanMode = 'onboarding' | 'retake';

type LocationData = {
  city: string;
  lat: number;
  lng: number;
  climateLabel?: string;
  styleHint?: string;
  minToday?: number;
  maxToday?: number;
  tempNow?: number;
  condition?: string;
};

type RetakeSnapshot = {
  analysis: SkinAnalysisResult | null;
  faceUri: string | null;
};

type OnboardingState = {
  step: OnboardingStep;
  /** Full first-time setup vs Profile → Retake skin scan. */
  scanMode: ScanMode;
  faceUri: string | null;
  /** Original camera/gallery URI kept in memory for upload fallback. */
  faceCaptureUri: string | null;
  analysis: SkinAnalysisResult | null;
  bodyShape: string | null;
  location: LocationData | null;
  dressCodes: string[];
  styleVibes: string[];
  styleArchetype: string | null;
  favoriteColorHexes: string[];
  /** Skin fields restored if the user cancels a retake. */
  retakeSnapshot: RetakeSnapshot | null;
  setStep: (step: OnboardingStep) => void;
  /** Persist face into wardrobe image store, then keep a renderable URI in memory. */
  setFaceUri: (uri: string | null) => Promise<string | null>;
  /** Resolved face URI safe for <Image> (after hydrate / persist). */
  faceDisplayUri: () => string | null;
  setAnalysis: (analysis: SkinAnalysisResult | null) => void;
  setBodyShape: (id: string) => void;
  setLocation: (location: LocationData | null) => void;
  toggleDressCode: (id: string) => { ok: boolean; reason?: string };
  toggleStyleVibe: (id: string) => { ok: boolean; reason?: string };
  setStyleVibes: (ids: string[]) => void;
  setDressCodes: (ids: string[]) => void;
  toggleFavoriteColor: (hex: string) => void;
  finalizeDna: () => void;
  /** Profile → Retake: keep body/dress/personality; only refresh skin. */
  startRetake: () => void;
  /** Leave retake without saving a new scan. */
  cancelRetake: () => void;
  /** Finish retake after palette/metal — keep new analysis, restore step=done. */
  finishRetake: () => void;
  hasCompletedStyleDna: () => boolean;
  isRetakeScan: () => boolean;
  reset: () => void;
};

const initialState = {
  step: 'skin_intro' as OnboardingStep,
  scanMode: 'onboarding' as ScanMode,
  faceUri: null as string | null,
  faceCaptureUri: null as string | null,
  analysis: null as SkinAnalysisResult | null,
  bodyShape: null as string | null,
  location: null as LocationData | null,
  dressCodes: [] as string[],
  styleVibes: [] as string[],
  styleArchetype: null as string | null,
  favoriteColorHexes: [] as string[],
  retakeSnapshot: null as RetakeSnapshot | null,
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set, get) => ({
      ...initialState,
      setStep: (step) => {
        set({ step });
        syncProfileLater();
        if (step === 'done') syncOnboardingLater();
      },
      setFaceUri: async (uri) => {
        if (!uri) {
          set({ faceUri: null, faceCaptureUri: null });
          return null;
        }
        const stored = await persistUserImage(USER_IMAGE_IDS.face, uri);
        const render = resolveUserImage(USER_IMAGE_IDS.face, stored) || uri;
        set({ faceUri: render, faceCaptureUri: uri });
        return render;
      },
      faceDisplayUri: () =>
        resolveUserImage(USER_IMAGE_IDS.face, get().faceUri) || get().faceUri,
      setAnalysis: (analysis) => {
        set({ analysis });
        if (analysis?.skin_tone) syncOnboardingLater();
      },
      setBodyShape: (bodyShape) => set({ bodyShape }),
      setLocation: (location) => {
        set({ location });
        syncProfileLater();
      },
      toggleDressCode: (id) => {
        const current = get().dressCodes;
        if (current.includes(id)) {
          set({ dressCodes: current.filter((x) => x !== id) });
          return { ok: true };
        }
        if (current.length >= 2) {
          return { ok: false, reason: 'You can select up to 2 dress codes' };
        }
        set({ dressCodes: [...current, id] });
        return { ok: true };
      },
      toggleStyleVibe: (id) => {
        const current = get().styleVibes;
        if (current.includes(id)) {
          set({ styleVibes: current.filter((x) => x !== id) });
          return { ok: true };
        }
        if (current.length >= 3) {
          return { ok: false, reason: 'You can select up to 3 styles' };
        }
        set({ styleVibes: [...current, id] });
        return { ok: true };
      },
      setStyleVibes: (ids) => set({ styleVibes: ids.slice(0, 3) }),
      setDressCodes: (ids) => set({ dressCodes: ids.slice(0, 2) }),
      toggleFavoriteColor: (hex) => {
        const current = get().favoriteColorHexes;
        if (current.includes(hex)) {
          set({ favoriteColorHexes: current.filter((h) => h !== hex) });
          return;
        }
        set({ favoriteColorHexes: [...current, hex].slice(0, 6) });
      },
      finalizeDna: () => {
        const archetype = deriveStyleArchetype(get().styleVibes);
        set({
          styleArchetype: archetype,
          analysis: get().analysis,
          step: 'dna',
        });
      },

      hasCompletedStyleDna: () => {
        const state = get();
        return Boolean(
          state.analysis?.skin_tone &&
            (state.styleArchetype ||
              (state.bodyShape && state.dressCodes.length && state.styleVibes.length)),
        );
      },

      isRetakeScan: () => get().scanMode === 'retake',

      startRetake: () => {
        const state = get();
        set({
          scanMode: 'retake',
          retakeSnapshot: {
            analysis: state.analysis,
            faceUri: state.faceUri,
          },
          // Keep existing analysis until a new photo is captured.
          faceUri: null,
          step: 'skin_intro',
        });
      },

      cancelRetake: () => {
        const snap = get().retakeSnapshot;
        set({
          scanMode: 'onboarding',
          analysis: snap?.analysis ?? get().analysis,
          faceUri: snap?.faceUri ?? get().faceUri,
          retakeSnapshot: null,
          step: 'done',
        });
        syncProfileLater();
      },

      finishRetake: () => {
        set({
          scanMode: 'onboarding',
          retakeSnapshot: null,
          // New analysis / faceUri already set by the scan flow — never invent a mock.
          analysis: get().analysis,
          step: 'done',
        });
        syncOnboardingLater();
      },

      reset: () => set({ ...initialState }),
    }),
    {
      name: 'stylemuse-onboarding',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        step: state.step,
        scanMode: state.scanMode,
        faceUri: toPersistableImageUri(state.faceUri, USER_IMAGE_IDS.face),
        analysis: state.analysis,
        bodyShape: state.bodyShape,
        location: state.location,
        dressCodes: state.dressCodes,
        styleVibes: state.styleVibes,
        styleArchetype: state.styleArchetype,
        favoriteColorHexes: state.favoriteColorHexes,
        retakeSnapshot: state.retakeSnapshot
          ? {
              analysis: state.retakeSnapshot.analysis,
              faceUri: toPersistableImageUri(
                state.retakeSnapshot.faceUri,
                USER_IMAGE_IDS.face,
              ),
            }
          : null,
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) return;
        void (async () => {
          const current = useOnboardingStore.getState();
          const entries: { id: string; uri: string }[] = [];
          if (current.faceUri) {
            entries.push({ id: USER_IMAGE_IDS.face, uri: current.faceUri });
          }
          if (current.retakeSnapshot?.faceUri) {
            entries.push({
              id: USER_IMAGE_IDS.face,
              uri: current.retakeSnapshot.faceUri,
            });
          }
          if (entries.length) await hydrateWardrobeImages(entries);
          const faceUri =
            resolveUserImage(USER_IMAGE_IDS.face, current.faceUri) || current.faceUri;
          const snap = current.retakeSnapshot;
          useOnboardingStore.setState({
            faceUri,
            retakeSnapshot: snap
              ? {
                  analysis: snap.analysis,
                  faceUri:
                    resolveUserImage(USER_IMAGE_IDS.face, snap.faceUri) || snap.faceUri,
                }
              : null,
          });
        })();
      },
    },
  ),
);

export const STEP_ROUTES: Record<OnboardingStep, string> = {
  skin_intro: '/(onboarding)/skin-intro',
  capture: '/(onboarding)/capture',
  review: '/(onboarding)/review',
  analyzing: '/(onboarding)/analyzing',
  result: '/(onboarding)/result',
  confirm_tone: '/(onboarding)/confirm-tone',
  palette: '/(onboarding)/palette',
  metal: '/(onboarding)/metal',
  body_shape: '/(onboarding)/body-shape',
  location: '/(onboarding)/location',
  dress_code: '/(onboarding)/dress-code',
  style_personality: '/(onboarding)/style-personality',
  creating_dna: '/(onboarding)/creating-dna',
  dna: '/(onboarding)/style-dna',
  done: '/(auth)/splash',
};
