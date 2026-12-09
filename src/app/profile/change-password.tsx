import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PasswordRules } from '@/components/ui/PasswordRules';
import { signInWithEmail, updatePassword as updateSupabasePassword } from '@/lib/api/auth';
import { safeBack } from '@/lib/nav';
import { isPasswordValid } from '@/lib/validation';
import { useAuthStore } from '@/stores/auth';
import { spacing } from '@/theme/tokens';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const email = useAuthStore((s) => s.email);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{
    current?: string | null;
    next?: string | null;
    confirm?: string | null;
  }>({});
  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    return (
      current.length > 0 &&
      isPasswordValid(next) &&
      next === confirm &&
      next !== current
    );
  }, [current, next, confirm]);

  const handleUpdate = async () => {
    const nextErrors: typeof errors = {};
    if (!current) nextErrors.current = 'Current password is required';
    if (!isPasswordValid(next)) nextErrors.next = 'Password does not meet all requirements';
    if (next && next === current) {
      nextErrors.next = "Choose a password you haven't used before";
    }
    if (next !== confirm) nextErrors.confirm = 'Passwords do not match';
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const check = await signInWithEmail({ email, password: current });
      if (!check.ok) {
        setErrors((e) => ({ ...e, current: 'Current password is incorrect' }));
        return;
      }
      const result = await updateSupabasePassword(next);
      if (!result.ok) {
        setErrors((e) => ({ ...e, next: result.error }));
        return;
      }
      router.replace('/profile/password-updated');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Change password"
      subtitle="Update your password to keep your account secure."
      onBack={() => safeBack('/profile/settings')}>
      <PasswordInput
        label="Current Password"
        placeholder="Enter current password"
        value={current}
        onChangeText={(v) => {
          setCurrent(v);
          setErrors((e) => ({ ...e, current: null }));
        }}
        error={errors.current}
        textContentType="password"
        returnKeyType="next"
      />

      <View style={styles.block}>
        <PasswordInput
          label="New Password"
          placeholder="Enter new password"
          value={next}
          onChangeText={(v) => {
            setNext(v);
            setErrors((e) => ({ ...e, next: null }));
          }}
          error={errors.next}
          textContentType="newPassword"
          returnKeyType="next"
        />
        <PasswordRules password={next} />
      </View>

      <PasswordInput
        label="Confirm New Password"
        placeholder="Re-enter new password"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          setErrors((e) => ({ ...e, confirm: null }));
        }}
        error={errors.confirm}
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={handleUpdate}
      />

      <View style={styles.cta}>
        <Button
          label="Update Password"
          loading={loading}
          disabled={!canSubmit}
          onPress={handleUpdate}
        />
        <Button
          label="Cancel"
          variant="text"
          onPress={() => safeBack('/profile/settings')}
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
    gap: spacing.sm,
  },
});
