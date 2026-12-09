import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, fonts, spacing } from '@/theme/tokens';

type StepChecklistProps = {
  steps: string[];
  activeIndex: number;
};

export function StepChecklist({ steps, activeIndex }: StepChecklistProps) {
  return (
    <View style={styles.list}>
      {steps.map((label, index) => {
        const done = index < activeIndex;
        const current = index === activeIndex;
        return (
          <View key={label} style={styles.row}>
            <View
              style={[
                styles.icon,
                done && styles.iconDone,
                current && styles.iconCurrent,
              ]}>
              {done ? (
                <Ionicons name="checkmark" size={12} color={colors.ctaText} />
              ) : (
                <View style={[styles.dot, current && styles.dotCurrent]} />
              )}
            </View>
            <Text
              style={[
                styles.label,
                (done || current) && styles.labelActive,
              ]}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  iconDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconCurrent: {
    borderColor: colors.gold,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotCurrent: {
    backgroundColor: colors.gold,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  labelActive: {
    color: colors.textPrimary,
    fontFamily: fonts.bodySemiBold,
  },
});
