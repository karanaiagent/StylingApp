import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { syncOnboardingToCloud } from '@/lib/api/user-data';
import { useAuthStore } from '@/stores/auth';
import { STEP_ROUTES, useOnboardingStore } from '@/stores/onboarding';

export default function Index() {
  const step = useOnboardingStore((s) => s.step);
  const scanMode = useOnboardingStore((s) => s.scanMode);
  const styleArchetype = useOnboardingStore((s) => s.styleArchetype);
  const bodyShape = useOnboardingStore((s) => s.bodyShape);
  const dressCodes = useOnboardingStore((s) => s.dressCodes);
  const styleVibes = useOnboardingStore((s) => s.styleVibes);
  const analysis = useOnboardingStore((s) => s.analysis);
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const authHydrated = useAuthStore((s) => s.hasHydrated);
  const cloudReady = useAuthStore((s) => s.cloudReady);
  const [ready, setReady] = useState(false);

  const hasCompletedStyleDna = Boolean(
    analysis?.skin_tone &&
      (styleArchetype || (bodyShape && dressCodes.length && styleVibes.length)),
  );

  useEffect(() => {
    // Wait a tick so zustand persist can hydrate
    const id = setTimeout(() => setReady(true), 50);
    return () => clearTimeout(id);
  }, []);

  // Repair: completed DNA stuck on skin_intro after a wiped/cancelled retake.
  useEffect(() => {
    if (!ready || !authHydrated || !cloudReady || !isLoggedIn) return;
    if (scanMode === 'retake') return;
    if (step !== 'done' && hasCompletedStyleDna) {
      useOnboardingStore.setState({ step: 'done', scanMode: 'onboarding' });
      void syncOnboardingToCloud();
    }
  }, [ready, authHydrated, cloudReady, isLoggedIn, scanMode, step, hasCompletedStyleDna, analysis]);

  if (!ready || !authHydrated) return null;
  if (isLoggedIn && !cloudReady) return null;

  if (!isLoggedIn) {
    return <Redirect href="/(auth)/splash" />;
  }

  // Mid-retake: resume the skin-scan screens only.
  if (scanMode === 'retake') {
    const href = step === 'done' ? '/(onboarding)/skin-intro' : STEP_ROUTES[step];
    return <Redirect href={href as any} />;
  }

  if (step === 'done' || hasCompletedStyleDna) {
    return <Redirect href="/(tabs)/home" />;
  }

  if (analysis?.skin_tone && (step === 'skin_intro' || step === 'capture' || step === 'review' || step === 'analyzing')) {
    return <Redirect href="/(onboarding)/result" />;
  }

  if (step !== 'skin_intro') {
    return <Redirect href={STEP_ROUTES[step] as any} />;
  }

  return <Redirect href="/(onboarding)/skin-intro" />;
}
