import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors, fonts, radii, sizes, spacing } from '@/theme/tokens';

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  length?: number;
  onComplete?: (value: string) => void;
};

type InputHandle = {
  focus: () => void;
};

export function OtpInput({
  value,
  onChange,
  error = false,
  length = 8,
  onComplete,
}: OtpInputProps) {
  const inputs = useRef<(InputHandle | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const updateAt = (index: number, char: string) => {
    const nextDigits = [...digits];
    nextDigits[index] = char;
    const next = nextDigits.join('').slice(0, length);
    onChange(next);
    if (next.length === length) {
      onComplete?.(next);
    }
  };

  const handleChange = (index: number, text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length === 0) {
      updateAt(index, '');
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, length);
      onChange(pasted);
      const focusAt = Math.min(pasted.length, length - 1);
      inputs.current[focusAt]?.focus();
      setFocusedIndex(focusAt);
      if (pasted.length === length) onComplete?.(pasted);
      return;
    }

    updateAt(index, cleaned);
    if (index < length - 1) {
      inputs.current[index + 1]?.focus();
      setFocusedIndex(index + 1);
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      updateAt(index - 1, '');
      inputs.current[index - 1]?.focus();
      setFocusedIndex(index - 1);
    }
  };

  return (
    <View style={styles.row}>
      {digits.map((digit, index) => {
        const focused = focusedIndex === index;
        return (
          <TextInput
            key={index}
            ref={(ref) => {
              inputs.current[index] = ref;
            }}
            value={digit}
            onChangeText={(text) => handleChange(index, text)}
            onKeyPress={(e) => handleKeyPress(index, e.nativeEvent.key)}
            onFocus={() => setFocusedIndex(index)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={index === 0 ? length : 1}
            style={[
              styles.box,
              focused && !error && styles.boxFocused,
              digit && !error && styles.boxFilled,
              error && styles.boxError,
            ]}
            selectionColor={colors.primary}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  box: {
    flex: 1,
    minWidth: 0,
    maxWidth: sizes.otpBox,
    height: sizes.otpBox,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    textAlign: 'center',
    fontFamily: fonts.bodySemiBold,
    fontSize: 18,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  boxFocused: {
    borderColor: colors.borderFocused,
  },
  boxFilled: {
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: colors.borderError,
  },
});
