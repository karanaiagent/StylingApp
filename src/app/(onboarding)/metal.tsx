import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const METAL_IMAGES: Record<string, number> = {
  'Yellow Gold': require('@/assets/images/metals/yellow-gold.jpg'),
  'Rose Gold': require('@/assets/images/metals/rose-gold.jpg'),
  'Silver & Platinum': require('@/assets/images/metals/silver.jpg'),
  'White Gold': require('@/assets/images/metals/white-gold.jpg'),
  'Mixed Metals': require('@/assets/images/metals/silver.jpg'),
};

export default function MetalScreen() {
  const router = useRouter();
  const analysis = useOnboardingStore((s) => s.analysis);
  const setStep = useOnboardingStore((s) => s.setStep);
  const scanMode = useOnboardingStore((s) => s.scanMode);
  const finishRetake = useOnboardingStore((s) => s.finishRetake);
  const retaking = scanMode === 'retake';

  useEffect(() => {
    if (!analysis) {
      router.replace('/(onboarding)/skin-intro');
    }
  }, [analysis, router]);

  if (!analysis) return null;

  const bestImage =
    METAL_IMAGES[analysis.best_metal.name] ?? METAL_IMAGES['Yellow Gold'];
  const secondImage =
    METAL_IMAGES[analysis.second_metal.name] ?? METAL_IMAGES['Rose Gold'];

  return (
    <OnboardingScaffold
      eyebrow="JEWELRY MATCH"
      title="Your Best Metal Match"
      subtitle="We analyzed how light reflects against your skin tones to recommend metals that heighten your radiance."
      primaryLabel={retaking ? 'Save Skin Update' : 'Continue'}
      onPrimary={() => {
        if (retaking) {
          finishRetake();
          router.replace('/profile/style');
          return;
        }
        setStep('body_shape');
        router.push('/(onboarding)/body-shape');
      }}>
      <View style={styles.bestCard}>
        <Image source={bestImage} style={styles.bestImage} resizeMode="cover" />
        <View style={styles.bestCopy}>
          <View style={styles.nameRow}>
            <Text style={styles.metalName}>{analysis.best_metal.name}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>BEST MATCH</Text>
            </View>
          </View>
          <Text style={styles.reason}>{analysis.best_metal.reason}</Text>
        </View>
      </View>

      <View style={styles.secondCard}>
        <Image source={secondImage} style={styles.secondImage} />
        <View style={styles.secondCopy}>
          <Text style={styles.secondName}>{analysis.second_metal.name}</Text>
          <Text style={styles.secondReason}>{analysis.second_metal.reason}</Text>
        </View>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  bestCard: {
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  bestImage: {
    width: '100%',
    height: 200,
  },
  bestCopy: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  metalName: {
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.textPrimary,
  },
  badge: {
    backgroundColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: fonts.fieldTitle,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.ctaText,
  },
  reason: {
    ...typography.body,
  },
  secondCard: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
    alignItems: 'center',
  },
  secondImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  secondCopy: {
    flex: 1,
    gap: 4,
  },
  secondName: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  secondReason: {
    ...typography.caption,
  },
});
