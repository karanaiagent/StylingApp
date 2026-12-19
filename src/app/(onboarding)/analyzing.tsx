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
import { RetakeSheet } from '@/components/onboarding/RetakeSheet';
import { ProgressBar } from '@/components/onboarding/ProgressBar';
import { StepChecklist } from '@/components/onboarding/StepChecklist';
import { Button } from '@/components/ui/Button';
import { analyzeSkin } from '@/lib/api/analyze-skin-remote';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const STEPS = [
  'Checking your photo',
  'Finding your skin tone',
  'Building your palette',
];

export default function AnalyzingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ uri?: string }>();
  const faceUri = useOnboardingStore((s) => s.faceDisplayUri());
  const faceCaptureUri = useOnboardingStore((s) => s.faceCaptureUri);
  const setAnalysis = useOnboardingStore((s) => s.setAnalysis);
  const setStep = useOnboardingStore((s) => s.setStep);
  // Prefer the original camera/gallery JPEG. Route params can mangle file:// URIs.
  const uri = faceCaptureUri || faceUri || params.uri || null;

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0.08);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retakeReason, setRetakeReason] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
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
    let progressTimer: ReturnType<typeof setInterval> | undefined;

    const run = async () => {
      const onboarding = useOnboardingStore.getState();
      // A completed scan is reused unless the user explicitly chose Retake.
      if (onboarding.analysis?.skin_tone && onboarding.scanMode !== 'retake') {
        setStep('result');
        router.replace('/(onboarding)/result');
        return;
      }

      setError(null);
      setBusy(false);
      setRetakeReason(null);
      setDone(false);
      setActiveIndex(0);
      setProgress(0.08);
      // Clear any previous result — never show stale/fake analysis while scanning.
      setAnalysis(null);

      progressTimer = setInterval(() => {
        setProgress((p) => Math.min(p + 0.03, 0.9));
      }, 400);

      try {
        const result = await analyzeSkin(uri, {
          onStage: (stage) => {
            if (cancelled) return;
            if (stage === 'upload') setActiveIndex(0);
            if (stage === 'analyze') setActiveIndex(1);
          },
        });
        if (cancelled) return;

        clearInterval(progressTimer);

        if (!result.ok) {
          if ('retake' in result && result.retake) {
            setRetakeReason(result.reason);
            return;
          }
          const message = 'error' in result ? result.error : '';
          if (message === 'busy') {
            setBusy(true);
            return;
          }
          if (__DEV__ && message) {
            console.warn('[analyze-skin]', message);
          }
          setError(
            message && message !== 'Edge Function returned a non-2xx status code'
              ? message
              : "We couldn't analyse your photo",
          );
          return;
        }

        // Only store server analysis — never invent a local result.
        setActiveIndex(2);
        setProgress(1);
        setAnalysis(result.analysis);
        setDone(true);
        await new Promise((r) => setTimeout(r, 350));
        if (cancelled) return;
        setStep('result');
        router.replace('/(onboarding)/result');
      } catch (e) {
        if (cancelled) return;
        clearInterval(progressTimer);
        const message = e instanceof Error ? e.message : '';
        if (__DEV__ && message) console.warn('[analyze-skin]', message);
        setError(message || "We couldn't analyse your photo");
      }
    };

    void run();
    return () => {
      cancelled = true;
      if (progressTimer) clearInterval(progressTimer);
    };
  }, [router, setAnalysis, setStep, uri, retryKey]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  if (busy) {
    return (
      <OnboardingScaffold
        title="Please wait"
        hideBack
        primaryLabel="Try Again"
        onPrimary={() => setRetryKey((k) => k + 1)}>
        <Text style={styles.error}>
          Lots of people are scanning. Try again in a minute.
        </Text>
      </OnboardingScaffold>
    );
  }

  if (error) {
    return (
      <OnboardingScaffold
        title="Analyzing"
        hideBack
        primaryLabel="Try Again"
        onPrimary={() => setRetryKey((k) => k + 1)}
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
        </View>
      </View>

      <RetakeSheet
        visible={Boolean(retakeReason)}
        reason={retakeReason || ''}
        onRetake={() => router.replace('/(onboarding)/capture')}
      />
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
  error: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
  },
});
