import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { MOCK_SKIN_ANALYSIS } from '@/data/mock-style-profile';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function AnalysisResultScreen() {
  const router = useRouter();
  const analysis = useOnboardingStore((s) => s.analysis) ?? MOCK_SKIN_ANALYSIS;
  const setStep = useOnboardingStore((s) => s.setStep);

  return (
    <OnboardingScaffold
      eyebrow="ANALYSIS RESULT"
      title={`${analysis.undertone_label.split(' ')[0]} Undertone`}
      primaryLabel="See My Colors"
      onPrimary={() => {
        setStep('palette');
        router.push('/(onboarding)/palette');
      }}>
      <View style={styles.swatchWrap}>
        <View style={[styles.swatch, { backgroundColor: analysis.undertone_hex }]} />
      </View>

      <View style={styles.creamCard}>
        <Text style={styles.headline}>{analysis.headline}</Text>
        <Text style={styles.description}>{analysis.description}</Text>
      </View>

      <View style={styles.means}>
        <Text style={styles.meansTitle}>WHAT THIS MEANS</Text>
        {analysis.what_it_means.map((item) => (
          <View key={item} style={styles.bulletRow}>
            <View style={styles.bullet} />
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={styles.privacy}>
        <Ionicons name="sparkles-outline" size={16} color={colors.gold} />
        <Text style={styles.privacyText}>
          Your photo is deleted after analysis.
        </Text>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  swatchWrap: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  swatch: {
    width: 120,
    height: 120,
    borderRadius: 60,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  creamCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  headline: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
  },
  description: {
    ...typography.body,
  },
  means: {
    gap: spacing.md,
  },
  meansTitle: {
    ...typography.eyebrow,
    color: colors.textSecondary,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  bullet: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.gold,
    marginTop: 6,
  },
  bulletText: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  privacyText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
  },
});
