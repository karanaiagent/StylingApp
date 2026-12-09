import { useEffect, useState } from 'react';
import { BackHandler, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { ProgressRing } from '@/components/onboarding/ProgressRing';
import { StepChecklist } from '@/components/onboarding/StepChecklist';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing } from '@/theme/tokens';

const STEPS = [
  'Analyzing your color palette',
  'Understanding your lifestyle',
  'Matching your style personality',
  'Building your recommendations',
  'Finalizing your Style DNA',
];

export default function CreatingDnaScreen() {
  const router = useRouter();
  const faceUri = useOnboardingStore((s) => s.faceDisplayUri());
  const finalizeDna = useOnboardingStore((s) => s.finalizeDna);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const start = Date.now();
    const duration = 4000;

    const tick = setInterval(() => {
      const elapsed = Date.now() - start;
      const raw = Math.min(elapsed / duration, 1);
      // Hold near 90% until "save" completes
      const visual = raw < 0.9 ? raw : Math.min(0.9 + (raw - 0.9) * 0.2, 0.92);
      setProgress(visual);
      setActiveIndex(Math.min(Math.floor(raw * STEPS.length), STEPS.length - 1));
    }, 50);

    const finish = async () => {
      await new Promise((r) => setTimeout(r, duration + 300));
      if (cancelled) return;
      finalizeDna();
      setProgress(1);
      setActiveIndex(STEPS.length);
      await new Promise((r) => setTimeout(r, 350));
      if (cancelled) return;
      router.replace('/(onboarding)/style-dna');
    };

    finish();
    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [finalizeDna, router]);

  return (
    <OnboardingScaffold
      eyebrow="AI CLOTHING ENGINE"
      title="Creating your Style DNA..."
      subtitle="A personalized snapshot of what makes your style uniquely yours."
      hideBack
      scroll={false}>
      <View style={styles.center}>
        <View style={styles.ringWrap}>
          <ProgressRing size={200} progress={progress} showPercent={false}>
            {faceUri ? (
              <Image source={{ uri: faceUri }} style={styles.face} />
            ) : (
              <View style={[styles.face, styles.faceFallback]} />
            )}
          </ProgressRing>
          <View style={styles.percentBadge}>
            <Text style={styles.percentText}>{Math.round(progress * 100)}%</Text>
          </View>
        </View>
        <View style={styles.card}>
          <StepChecklist
            steps={STEPS}
            activeIndex={Math.min(activeIndex, STEPS.length - 1)}
          />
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
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  faceFallback: {
    backgroundColor: colors.cream,
  },
  percentBadge: {
    position: 'absolute',
    bottom: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  percentText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.ctaText,
  },
  card: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
});
