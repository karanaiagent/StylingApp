import { Redirect } from 'expo-router';
import { useSyncExternalStore, type PropsWithChildren } from 'react';

import { useAuthStore } from '@/stores/auth';
import { STEP_ROUTES, useOnboardingStore } from '@/stores/onboarding';

function subscribeOnboardingHydration(onStoreChange: () => void) {
  return useOnboardingStore.persist.onFinishHydration(onStoreChange);
}

/**
 * Keep unfinished accounts inside onboarding, even if a tab/profile URL is opened.
 */
export function RequireOnboarding({ children }: PropsWithChildren) {
  const hydrated = useSyncExternalStore(
    subscribeOnboardingHydration,
    () => useOnboardingStore.persist.hasHydrated(),
    () => false,
  );
  const step = useOnboardingStore((s) => s.step);
  const scanMode = useOnboardingStore((s) => s.scanMode);
  const analysis = useOnboardingStore((s) => s.analysis);
  const styleArchetype = useOnboardingStore((s) => s.styleArchetype);
  const bodyShape = useOnboardingStore((s) => s.bodyShape);
  const dressCodes = useOnboardingStore((s) => s.dressCodes);
  const styleVibes = useOnboardingStore((s) => s.styleVibes);
  const cloudReady = useAuthStore((s) => s.cloudReady);

  const hasCompletedStyleDna = Boolean(
    analysis?.skin_tone &&
      (styleArchetype || (bodyShape && dressCodes.length && styleVibes.length)),
  );

  if (!hydrated || !cloudReady) return null;

  if (scanMode === 'retake') {
    const href = step === 'done' ? '/(onboarding)/skin-intro' : STEP_ROUTES[step];
    return <Redirect href={href as any} />;
  }

  if (step === 'done' || hasCompletedStyleDna) {
    return children;
  }

  const href = step === 'skin_intro' ? '/(onboarding)/skin-intro' : STEP_ROUTES[step];
  return <Redirect href={(href || '/(onboarding)/skin-intro') as any} />;
}
