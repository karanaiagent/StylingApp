import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, radii, sizes, spacing, typography } from '@/theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'text';

type ButtonProps = PressableProps & {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  style,
  icon,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const iconColor = variant === 'primary' ? colors.ctaText : colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'text' && styles.textBtn,
        variant === 'primary' && pressed && !isDisabled && styles.primaryPressed,
        variant === 'secondary' && pressed && !isDisabled && styles.secondaryPressed,
        isDisabled && variant !== 'text' && styles.disabled,
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.ctaText : colors.primary} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={18} color={iconColor} /> : null}
          <Text
            style={[
              variant === 'primary' && styles.primaryLabel,
              variant === 'secondary' && styles.secondaryLabel,
              variant === 'text' && styles.textLabel,
              isDisabled && variant === 'primary' && styles.disabledLabel,
            ]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.buttonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  primaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  secondary: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryPressed: {
    backgroundColor: colors.backgroundMuted,
  },
  textBtn: {
    height: 'auto',
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.45,
  },
  primaryLabel: {
    ...typography.cta,
    lineHeight: 22,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  secondaryLabel: {
    ...typography.ctaSecondary,
    lineHeight: 20,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  textLabel: {
    ...typography.link,
    lineHeight: 20,
    includeFontPadding: false,
    textDecorationLine: 'underline',
  },
  disabledLabel: {
    color: colors.ctaText,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
