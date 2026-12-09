import { StyleSheet, Text, View } from 'react-native';

import type { DailyLook } from '@/data/mock-looks';
import { itemsForLook } from '@/data/mock-looks';
import { colors, radii, spacing, typography } from '@/theme/tokens';

type LookSlotCardsProps = {
  look: DailyLook;
};

/**
 * Simple text summary of pieces — no multi-photo grid.
 * Today's Look hero already shows the one real outfit photo.
 */
export function LookSlotCards({ look }: LookSlotCardsProps) {
  const pieces = itemsForLook(look);
  const names = pieces.map((p) => p.name).filter(Boolean);

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.label}>This outfit</Text>
        <Text style={styles.hint}>One photo from your wardrobe</Text>
        {names.length ? (
          <Text style={styles.names}>{names.join(' · ')}</Text>
        ) : (
          <Text style={styles.names}>{look.title}</Text>
        )}
      </View>

      {look.colorAccent.length ? (
        <View style={styles.card}>
          <Text style={styles.label}>Color Accent</Text>
          <View style={styles.swatches}>
            {look.colorAccent.map((hex) => (
              <View key={hex} style={[styles.swatch, { backgroundColor: hex }]} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  label: {
    ...typography.fieldTitle,
    fontSize: 11,
    color: colors.gold,
  },
  hint: {
    ...typography.caption,
  },
  names: {
    ...typography.bodyPrimary,
    marginTop: spacing.xs,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
    minHeight: 40,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
