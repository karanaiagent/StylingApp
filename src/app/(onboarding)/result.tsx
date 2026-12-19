import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import type { SkinAnalysisResult } from '@/data/mock-style-profile';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function AnalysisResultScreen() {
  const router = useRouter();
  const analysis = useOnboardingStore((s) => s.analysis);
  const setStep = useOnboardingStore((s) => s.setStep);

  useEffect(() => {
    if (!analysis) {
      router.replace('/(onboarding)/skin-intro');
    }
  }, [analysis, router]);

  if (!analysis) return null;

  const measuredHex = analysis.measured?.skin_hex || analysis.undertone_hex;
  const lowConfidence =
    typeof analysis.confidence === 'number' && analysis.confidence < 0.6;

  return (
    <OnboardingScaffold
      eyebrow="ANALYSIS RESULT"
      title={`${analysis.undertone_label.split(' ')[0]} Undertone`}
      primaryLabel="See My Colors"
      onPrimary={() => {
        setStep('confirm_tone');
        router.push('/(onboarding)/confirm-tone');
      }}>
      <View style={styles.swatchWrap}>
        <View style={[styles.swatch, { backgroundColor: analysis.undertone_hex }]} />
        <View style={styles.measuredRow}>
          <View style={[styles.measuredDot, { backgroundColor: measuredHex }]} />
          <Text style={styles.measuredLabel}>Measured from your photo</Text>
        </View>
        {lowConfidence ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              setStep('capture');
              router.replace('/(onboarding)/capture');
            }}>
            <Text style={styles.rescanLink}>
              Rescan in daylight for a more accurate result
            </Text>
          </Pressable>
        ) : null}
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

      {__DEV__ ? <ScanDebugCard analysis={analysis} /> : null}
    </OnboardingScaffold>
  );
}

function ScanDebugCard({ analysis }: { analysis: SkinAnalysisResult }) {
  const m = analysis.measured;
  const rows: [string, string][] = [
    ['provider', analysis.provider ?? '—'],
    ['scan_version', analysis.scan_version != null ? String(analysis.scan_version) : '—'],
    ['confidence', analysis.confidence != null ? analysis.confidence.toFixed(2) : '—'],
    ['skin_hex', m?.skin_hex ?? analysis.undertone_hex ?? '—'],
    ['hair_hex', m?.hair_hex ?? '—'],
    ['eye_hex', m?.eye_hex ?? '—'],
    ['L', m ? m.L.toFixed(2) : '—'],
    ['a', m ? m.a.toFixed(2) : '—'],
    ['b', m ? m.b.toFixed(2) : '—'],
    ['ita', m ? m.ita.toFixed(2) : '—'],
    ['hue', m ? m.hue.toFixed(2) : '—'],
    ['chroma', m ? m.chroma.toFixed(2) : '—'],
    ['contrast', m ? m.contrast.toFixed(2) : '—'],
    ['undertone', analysis.undertone],
    ['season', analysis.season_palette],
    ['metal', analysis.best_metal.name],
  ];

  return (
    <View style={styles.debugCard}>
      <Text style={styles.debugTitle}>Scan debug</Text>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.debugRow}>
          <Text style={styles.debugKey}>{label}</Text>
          <Text style={styles.debugValue} selectable>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  swatchWrap: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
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
  measuredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  measuredDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  measuredLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rescanLink: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.primary,
    textDecorationLine: 'underline',
    textAlign: 'center',
    paddingHorizontal: spacing.md,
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
  debugCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
    padding: spacing.lg,
    gap: 6,
  },
  debugTitle: {
    ...typography.eyebrow,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  debugRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  debugKey: {
    fontFamily: fonts.caption,
    fontSize: 12,
    color: colors.textSecondary,
    width: 96,
  },
  debugValue: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
});
