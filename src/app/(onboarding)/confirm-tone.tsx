import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import {
  confirmTone,
  type MetalAnswer,
  type VeinsAnswer,
} from '@/lib/api/confirm-tone';
import { showAlert } from '@/lib/alert';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const METAL_OPTIONS: { id: MetalAnswer; label: string }[] = [
  { id: 'gold', label: 'Gold' },
  { id: 'silver', label: 'Silver' },
  { id: 'both', label: 'Both look good' },
];

const VEIN_OPTIONS: { id: VeinsAnswer; label: string }[] = [
  { id: 'green', label: 'Green' },
  { id: 'blue', label: 'Blue or purple' },
  { id: 'mix', label: "A mix, can't tell" },
];

export default function ConfirmToneScreen() {
  const router = useRouter();
  const setStep = useOnboardingStore((s) => s.setStep);
  const setAnalysis = useOnboardingStore((s) => s.setAnalysis);
  const [metal, setMetal] = useState<MetalAnswer | null>(null);
  const [veins, setVeins] = useState<VeinsAnswer | null>(null);
  const [loading, setLoading] = useState(false);

  const goPalette = () => {
    setStep('palette');
    router.push('/(onboarding)/palette');
  };

  const onContinue = async () => {
    if (!metal || !veins || loading) return;
    setLoading(true);
    try {
      const result = await confirmTone({ metal, veins });
      if (!result.ok) {
        showAlert('Couldn’t save', result.error || 'Please try again.');
        return;
      }
      // Only replace analysis with a server payload — never invent one.
      if (result.analysis) {
        setAnalysis(result.analysis);
      }
      goPalette();
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingScaffold
      eyebrow="QUICK CHECK"
      title="Help us confirm your undertone"
      primaryLabel="Continue"
      primaryDisabled={!metal || !veins}
      primaryLoading={loading}
      onPrimary={() => {
        void onContinue();
      }}
      secondary={
        <Pressable
          accessibilityRole="link"
          onPress={goPalette}
          disabled={loading}
          style={styles.skip}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      }
      backFallback="/(onboarding)/result">
      <View style={styles.block}>
        <Text style={styles.question}>Which looks better against your skin?</Text>
        <View style={styles.options}>
          {METAL_OPTIONS.map((opt) => {
            const selected = metal === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setMetal(opt.id)}
                style={[styles.option, selected && styles.optionSelected]}>
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.block}>
        <Text style={styles.question}>
          Look at the veins on your inner wrist in daylight. They look...
        </Text>
        <View style={styles.options}>
          {VEIN_OPTIONS.map((opt) => {
            const selected = veins === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setVeins(opt.id)}
                style={[styles.option, selected && styles.optionSelected]}>
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.md,
  },
  question: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  options: {
    gap: spacing.sm,
  },
  option: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.cream,
  },
  optionLabel: {
    ...typography.bodyPrimary,
    color: colors.textPrimary,
  },
  optionLabelSelected: {
    fontFamily: fonts.bodySemiBold,
  },
  skip: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  skipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
