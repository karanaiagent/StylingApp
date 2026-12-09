import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

type DnaRow = {
  label: string;
  value: string;
  swatch?: string;
  image?: number;
  dots?: string[];
};

type StyleDnaCardProps = {
  rows: DnaRow[];
  stones?: { name: string; hex: string }[];
};

export function StyleDnaCard({ rows, stones }: StyleDnaCardProps) {
  return (
    <View style={styles.card}>
      {rows.map((row, index) => (
        <View
          key={row.label}
          style={[styles.row, index < rows.length - 1 && styles.rowBorder]}>
          {row.swatch ? (
            <View style={[styles.visual, { backgroundColor: row.swatch }]} />
          ) : row.image ? (
            <Image source={row.image} style={styles.visualImage} />
          ) : (
            <View style={[styles.visual, styles.visualFallback]} />
          )}
          <View style={styles.copy}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.value}>{row.value}</Text>
            {row.dots ? (
              <View style={styles.dots}>
                {row.dots.map((hex) => (
                  <View key={hex} style={[styles.dot, { backgroundColor: hex }]} />
                ))}
              </View>
            ) : null}
          </View>
        </View>
      ))}

      {stones?.length ? (
        <View style={[styles.row, styles.stonesBlock]}>
          <Text style={styles.label}>Stone Compatibility</Text>
          <View style={styles.stones}>
            {stones.map((stone) => (
              <View key={stone.name} style={styles.stone}>
                <View style={[styles.stoneCircle, { backgroundColor: stone.hex }]} />
                <Text style={styles.stoneName}>{stone.name}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  visual: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  visualFallback: {
    backgroundColor: colors.cream,
  },
  visualImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  label: {
    ...typography.fieldTitle,
    fontSize: 11,
    color: colors.textSecondary,
  },
  value: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  stonesBlock: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  stones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  stone: {
    alignItems: 'center',
    gap: 4,
    width: 56,
  },
  stoneCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  stoneName: {
    fontFamily: fonts.caption,
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
