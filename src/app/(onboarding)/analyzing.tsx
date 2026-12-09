import { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { ProgressBar } from '@/components/onboarding/ProgressBar';
import { StepChecklist } from '@/components/onboarding/StepChecklist';
import { Button } from '@/components/ui/Button';
import { analyzeSkinPreferRemote } from '@/lib/api/analyze-skin-remote';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const STEPS = [
  'Analyzing skin tone',
  'Detecting undertone',
  'Preparing your palette',
  'Almost there...',
];

export default function AnalyzingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ uri?: string; scan?: string }>();
  const faceUri = useOnboardingStore((s) => s.faceDisplayUri());
  const setAnalysis = useOnboardingStore((s) => s.setAnalysis);
  const setStep = useOnboardingStore((s) => s.setStep);
  const uri = params.uri || faceUri;
  const scanToken = typeof params.scan === 'string' ? params.scan : '0';

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0.08);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 6000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let stepTimer: ReturnType<typeof setInterval> | undefined;
    let progressTimer: ReturnType<typeof setInterval> | undefined;

    const run = async () => {
      setError(null);
      setDone(false);
      setActiveIndex(0);
      setProgress(0.08);

      stepTimer = setInterval(() => {
        setActiveIndex((i) => Math.min(i + 1, STEPS.length - 2));
      }, 2500);

      progressTimer = setInterval(() => {
        setProgress((p) => Math.min(p + 0.04, 0.9));
      }, 400);

      try {
        setAnalysis(null);
        // Edge `analyze-skin` when signed in + deployed; otherwise local fallback
        const [analysis] = await Promise.all([
          analyzeSkinPreferRemote(uri, scanToken),
          new Promise((r) => setTimeout(r, 7800)),
        ]);
        if (cancelled) return;

        clearInterval(stepTimer);
        clearInterval(progressTimer);
        setActiveIndex(STEPS.length);
        setProgress(1);
        setAnalysis(analysis);
        setDone(true);
        await new Promise((r) => setTimeout(r, 400));
        if (cancelled) return;
        setStep('result');
        router.replace('/(onboarding)/result');
      } catch {
        if (cancelled) return;
        clearInterval(stepTimer);
        clearInterval(progressTimer);
        setError('Something went wrong');
      }
    };

    run();
    return () => {
      cancelled = true;
      if (stepTimer) clearInterval(stepTimer);
      if (progressTimer) clearInterval(progressTimer);
    };
  }, [router, setAnalysis, setStep, uri, scanToken]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  if (error) {
    return (
      <OnboardingScaffold
        title="Analyzing"
        hideBack
        primaryLabel="Try Again"
        onPrimary={() => router.replace({ pathname: '/(onboarding)/analyzing', params: { uri: uri || '' } })}
        secondary={
          <Button
            label="Retake Photo"
            variant="text"
            onPress={() => router.replace('/(onboarding)/capture')}
          />
        }>
        <Text style={styles.error}>{error}</Text>
      </OnboardingScaffold>
    );
  }

  return (
    <OnboardingScaffold title="Analyzing" hideBack scroll={false}>
      <View style={styles.center}>
        <View style={styles.photoWrap}>
          <Animated.View style={[styles.ring, ringStyle]} />
          {uri ? (
            <Image source={{ uri }} style={styles.photo} />
          ) : (
            <View style={[styles.photo, { backgroundColor: colors.cream }]} />
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.scanPill}>
            <Text style={styles.scanPillText}>✦ Scanning your coloring...</Text>
          </View>
          <Text style={styles.cardTitle}>Analyzing your unique coloring...</Text>
          <Text style={styles.cardCaption}>This only takes a moment</Text>
          <StepChecklist steps={STEPS} activeIndex={Math.min(activeIndex, STEPS.length - 1)} />
          <ProgressBar progress={done ? 1 : progress} />
          <Text style={styles.approx}>Approx. 10 seconds</Text>
        </View>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    gap: spacing.xxl,
    paddingTop: spacing.lg,
  },
  photoWrap: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.gold,
  },
  photo: {
    width: 156,
    height: 156,
    borderRadius: 78,
  },
  card: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  scanPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cream,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scanPillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.primary,
  },
  cardTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.textPrimary,
  },
  cardCaption: {
    ...typography.caption,
  },
  approx: {
    ...typography.caption,
    textAlign: 'center',
  },
  error: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
  },
});
