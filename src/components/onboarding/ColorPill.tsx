import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radii, spacing } from '@/theme/tokens';

function contrastText(hex: string) {
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? colors.textPrimary : colors.ctaText;
}

type ColorPillProps = {
  name: string;
  hex: string;
  outlined?: boolean;
  onPress?: () => void;
};

export function ColorPill({ name, hex, outlined = false, onPress }: ColorPillProps) {
  if (outlined) {
    return (
      <Pressable onPress={onPress} style={styles.outlined}>
        <View style={[styles.dot, { backgroundColor: hex }]} />
        <Text style={styles.outlinedLabel}>{name}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      style={[styles.filled, { backgroundColor: hex }]}>
      <Text style={[styles.filledLabel, { color: contrastText(hex) }]}>{name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filled: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  filledLabel: {
    fontFamily: fonts.fieldTitle,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  outlined: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  outlinedLabel: {
    fontFamily: fonts.fieldTitle,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textPrimary,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
