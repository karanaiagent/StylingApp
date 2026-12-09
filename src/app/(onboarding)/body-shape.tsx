import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BodyShapeCard } from '@/components/onboarding/BodyShapeCard';
import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { Button } from '@/components/ui/Button';
import { BODY_SHAPES } from '@/data/mock-style-profile';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

export default function BodyShapeScreen() {
  const router = useRouter();
  const bodyShape = useOnboardingStore((s) => s.bodyShape);
  const setBodyShape = useOnboardingStore((s) => s.setBodyShape);
  const setStep = useOnboardingStore((s) => s.setStep);
  const [sheetOpen, setSheetOpen] = useState(false);

  const top = BODY_SHAPES.slice(0, 3);
  const bottom = BODY_SHAPES.slice(3);

  return (
    <>
      <OnboardingScaffold
        eyebrow="PROPORTIONS"
        title="Choose Your Shape"
        subtitle="Select the silhouette that best matches your frame to tailor structural outfits."
        primaryLabel="Continue"
        primaryDisabled={!bodyShape}
        onPrimary={() => {
          setStep('location');
          router.push('/(onboarding)/location');
        }}
        secondary={
          <Pressable onPress={() => setSheetOpen(true)} style={styles.help}>
            <Text style={styles.helpText}>Not sure? See how to tell</Text>
          </Pressable>
        }>
        <View style={styles.grid}>
          <View style={styles.row}>
            {top.map((shape) => (
              <BodyShapeCard
                key={shape.id}
                id={shape.id}
                label={shape.label}
                selected={bodyShape === shape.id}
                onPress={() => setBodyShape(shape.id)}
                style={styles.cardTop}
              />
            ))}
          </View>
          <View style={styles.rowCenter}>
            {bottom.map((shape) => (
              <BodyShapeCard
                key={shape.id}
                id={shape.id}
                label={shape.label}
                selected={bodyShape === shape.id}
                onPress={() => setBodyShape(shape.id)}
                style={styles.cardBottom}
              />
            ))}
          </View>
        </View>
      </OnboardingScaffold>

      <Modal visible={sheetOpen} transparent animationType="slide">
        <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>How to tell your shape</Text>
          {BODY_SHAPES.map((shape) => (
            <View key={shape.id} style={styles.sheetRow}>
              <Text style={styles.sheetLabel}>{shape.label}</Text>
              <Text style={styles.sheetTip}>{shape.tip}</Text>
              <Text style={styles.sheetHint}>
                {shape.id === 'hourglass' && 'Shoulders ≈ hips, clear waist'}
                {shape.id === 'triangle' && 'Hips wider than shoulders'}
                {shape.id === 'round' && 'Fuller midsection'}
                {shape.id === 'rectangle' && 'Shoulders ≈ waist ≈ hips'}
                {shape.id === 'inverted_triangle' && 'Shoulders wider than hips'}
              </Text>
            </View>
          ))}
          <Button label="Got it" onPress={() => setSheetOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  // Three equal cards across the top row.
  cardTop: {
    width: '31.8%',
  },
  // Bottom cards keep the same minimum size but grow to fit longer labels
  // ("Inverted Triangle") instead of truncating them.
  cardBottom: {
    minWidth: '31.8%',
  },
  help: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  helpText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
    includeFontPadding: false,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.screen,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  sheetTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sheetRow: {
    gap: 2,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  sheetLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  sheetTip: {
    ...typography.caption,
  },
  sheetHint: {
    ...typography.caption,
    color: colors.gold,
    marginTop: 2,
  },
});
