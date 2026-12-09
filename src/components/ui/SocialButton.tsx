import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, fonts, radii, sizes, spacing } from '@/theme/tokens';

type Provider = 'google' | 'apple';

type SocialButtonProps = {
  provider: Provider;
  onPress?: () => void;
  disabled?: boolean;
};

function GoogleGlyph() {
  return (
    <View style={styles.googleGlyph}>
      <Text style={styles.googleG}>G</Text>
    </View>
  );
}

export function SocialButton({ provider, onPress, disabled }: SocialButtonProps) {
  if (provider === 'apple' && Platform.OS === 'android') {
    // Still show on Android if Apple is enabled later; keep for now per build doc option.
  }

  const label = provider === 'google' ? 'Continue with Google' : 'Continue with Apple';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}>
      {provider === 'google' ? (
        <GoogleGlyph />
      ) : (
        <Ionicons name="logo-apple" size={20} color={colors.textPrimary} />
      )}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    height: sizes.buttonHeight,
    borderRadius: radii.button,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pressed: {
    backgroundColor: colors.backgroundMuted,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  googleGlyph: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    color: '#4285F4',
  },
});
