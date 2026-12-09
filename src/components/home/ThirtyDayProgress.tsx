import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { THIRTY_DAY_TARGET } from '@/lib/constants';
import { colors, radii, spacing, typography } from '@/theme/tokens';

type ThirtyDayProgressProps = {
  daysCompleted: number;
};

export function ThirtyDayProgress({ daysCompleted }: ThirtyDayProgressProps) {
  const progress = Math.min(1, daysCompleted / THIRTY_DAY_TARGET);
  const onTrack = progress >= 0.5 || daysCompleted === 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Ionicons name="shirt-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Your 30 Day Progress</Text>
          <Text style={styles.meta}>
            {daysCompleted}/{THIRTY_DAY_TARGET} · Days completed
          </Text>
        </View>
        <View style={[styles.pill, !onTrack && styles.pillWarn]}>
          <Text style={[styles.pillText, !onTrack && styles.pillTextWarn]}>
            {onTrack ? 'ON TRACK' : 'FALLING BEHIND'}
          </Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.hint}>Keep logging outfits to unlock new combinations.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  meta: {
    ...typography.caption,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
  },
  pillWarn: {
    backgroundColor: '#F6E6DF',
  },
  pillText: {
    ...typography.caption,
    color: colors.gold,
    fontFamily: typography.link.fontFamily,
    fontSize: 10,
  },
  pillTextWarn: {
    color: colors.error,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.gold,
  },
  hint: {
    ...typography.caption,
  },
});
