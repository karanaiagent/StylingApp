import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PasswordRules } from '@/components/ui/PasswordRules';
import { updatePassword as updateSupabasePassword } from '@/lib/api/auth';
import { isPasswordValid } from '@/lib/validation';
import { colors, spacing, typography } from '@/theme/tokens';

export default function NewPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touchedConfirm, setTouchedConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    return isPasswordValid(password) && password === confirm;
  }, [password, confirm]);

  const confirmError =
    touchedConfirm && confirm && password !== confirm
      ? 'Passwords do not match'
      : null;

  const handleReset = async () => {
    setTouchedConfirm(true);
    setError(null);
    if (!canSubmit) return;
    setLoading(true);
    try {
      const result = await updateSupabasePassword(password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/(auth)/password-changed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Create a new password"
      subtitle="Choose a strong password you haven't used before.">
      <View style={styles.block}>
        <PasswordInput
          label="New Password"
          placeholder="Enter new password"
          value={password}
          onChangeText={setPassword}
          textContentType="newPassword"
          returnKeyType="next"
        />
        <PasswordRules password={password} />
      </View>

      <PasswordInput
        label="Confirm New Password"
        placeholder="Re-enter new password"
        value={confirm}
        onChangeText={setConfirm}
        onBlur={() => setTouchedConfirm(true)}
        error={confirmError}
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={handleReset}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.cta}>
        <Button
          label="Reset Password"
          loading={loading}
          disabled={!canSubmit}
          onPress={handleReset}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.md,
  },
  cta: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
  },
  error: {
    ...typography.caption,
    color: colors.error,
  },
});
