import { StyleSheet, Text, View } from 'react-native';

import { getPasswordRules, type PasswordRulesResult } from '@/lib/validation';
import { colors, fonts, spacing } from '@/theme/tokens';

const RULES: { key: keyof PasswordRulesResult; label: string }[] = [
  { key: 'min8', label: 'At least 8 characters' },
  { key: 'upper', label: 'One uppercase letter' },
  { key: 'number', label: 'One number' },
  { key: 'special', label: 'One special character' },
];

type PasswordRulesProps = {
  password: string;
};

export function PasswordRules({ password }: PasswordRulesProps) {
  const result = getPasswordRules(password);

  return (
    <View style={styles.list}>
      {RULES.map((rule) => {
        const met = result[rule.key];
        return (
          <View key={rule.key} style={styles.row}>
            <View style={[styles.dot, met ? styles.dotMet : styles.dotEmpty]} />
            <Text style={[styles.label, met && styles.labelMet]}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotMet: {
    backgroundColor: colors.gold,
  },
  dotEmpty: {
    borderWidth: 1.5,
    borderColor: colors.goldMuted,
    backgroundColor: 'transparent',
  },
  label: {
    fontFamily: fonts.caption,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  labelMet: {
    color: colors.textPrimary,
  },
});
