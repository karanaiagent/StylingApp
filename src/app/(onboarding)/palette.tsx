import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ColorPill } from '@/components/onboarding/ColorPill';
import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { paletteGroupLabels } from '@/lib/analyze-skin';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, spacing, typography } from '@/theme/tokens';

export default function PaletteScreen() {
  const router = useRouter();
  const analysis = useOnboardingStore((s) => s.analysis);
  const setStep = useOnboardingStore((s) => s.setStep);
  const [tooltip, setTooltip] = useState<string | null>(null);

  useEffect(() => {
    if (!analysis) {
      router.replace('/(onboarding)/skin-intro');
    }
  }, [analysis, router]);

  if (!analysis) return null;

  const labels = paletteGroupLabels(analysis);

  const rich = analysis.best_colors.filter((c) => c.group === 'rich_warm');
  const soft = analysis.best_colors.filter((c) => c.group === 'soft_neutral');

  return (
    <OnboardingScaffold
      eyebrow="PERSONAL PALETTE"
      title={`${analysis.season_palette} Palette`}
      subtitle={analysis.palette_description}
      primaryLabel="Continue"
      onPrimary={() => {
        setStep('metal');
        router.push('/(onboarding)/metal');
      }}>
      {tooltip ? (
        <Pressable onPress={() => setTooltip(null)} style={styles.tooltip}>
          <Text style={styles.tooltipText}>{tooltip}</Text>
        </Pressable>
      ) : null}

      <View style={styles.group}>
        <Text style={styles.groupLabel}>{labels.accent}</Text>
        <View style={styles.wrap}>
          {rich.map((c) => (
            <ColorPill
              key={c.name}
              name={c.name}
              hex={c.hex}
              onPress={() => setTooltip(`${c.name} · ${c.hex}`)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={styles.groupLabel}>{labels.neutral}</Text>
        <View style={styles.wrap}>
          {soft.map((c) => (
            <ColorPill
              key={c.name}
              name={c.name}
              hex={c.hex}
              onPress={() => setTooltip(`${c.name} · ${c.hex}`)}
            />
          ))}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.group}>
        <Text style={styles.groupLabel}>COLORS TO MINIMIZE</Text>
        <View style={styles.wrap}>
          {analysis.avoid_colors.map((c) => (
            <ColorPill
              key={c.name}
              name={c.name}
              hex={c.hex}
              outlined
              onPress={() => setTooltip(`${c.name} · ${c.hex}`)}
            />
          ))}
        </View>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.md,
  },
  groupLabel: {
    ...typography.eyebrow,
    color: colors.textSecondary,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
  },
  tooltip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.textPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tooltipText: {
    ...typography.caption,
    color: colors.ctaText,
  },
});
