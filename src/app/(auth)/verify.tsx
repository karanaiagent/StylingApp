import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { OtpInput } from '@/components/ui/OtpInput';
import { resendEmailOtp, verifyEmailOtp } from '@/lib/api/auth';
import { safeBack } from '@/lib/nav';
import { useAuthStore } from '@/stores/auth';
import { colors, spacing, typography } from '@/theme/tokens';

const RESEND_SECONDS = 30;

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function VerifyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; type?: string }>();
  const email = params.email ?? '';
  const type = params.type === 'recovery' ? 'recovery' : 'signup';
  const confirmPendingAccount = useAuthStore((s) => s.confirmPendingAccount);
  const clearPendingAccount = useAuthStore((s) => s.clearPendingAccount);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const verify = useCallback(
    async (token: string) => {
      if (token.length !== 8 || loading) return;
      setLoading(true);
      setError(null);
      try {
        const result = await verifyEmailOtp({ email, token, type });
        if (!result.ok) {
          setError(result.error);
          return;
        }

        if (type === 'signup') {
          confirmPendingAccount(result.data.user);
          router.replace('/(auth)/account-created');
        } else {
          router.replace({
            pathname: '/(auth)/new-password',
            params: { email },
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [confirmPendingAccount, email, loading, router, type],
  );

  const handleResend = async () => {
    if (secondsLeft > 0) return;
    setError(null);
    const result = await resendEmailOtp({ email, type });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSecondsLeft(RESEND_SECONDS);
    setCode('');
  };

  return (
    <AuthScreen
      title="Verify your email"
      subtitle="We sent a confirmation email to:"
      onBack={() => {
        if (type === 'signup') clearPendingAccount();
        safeBack(type === 'recovery' ? '/(auth)/forgot-password' : '/(auth)/sign-up');
      }}>
      <View style={styles.emailRow}>
        <Text style={styles.email}>{email}</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            if (type === 'signup') clearPendingAccount();
            safeBack(type === 'recovery' ? '/(auth)/forgot-password' : '/(auth)/sign-up');
          }}
          hitSlop={8}>
          <Text style={[typography.link, styles.underline]}>Edit</Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>
        If you turned <Text style={styles.hintStrong}>Confirm email OFF</Text> in Supabase, you do
        not need this screen — go back and use <Text style={styles.hintStrong}>Log in</Text> with
        your email and password.
      </Text>

      <Text style={styles.hintSecondary}>
        If Confirm email is still ON, Supabase usually sends a link (not a code). After opening the
        link, return here and tap Log in. Avoid tapping Resend quickly — wait a few seconds.
      </Text>

      <OtpInput
        value={code}
        length={8}
        onChange={(v) => {
          setCode(v);
          setError(null);
        }}
        error={Boolean(error)}
        onComplete={verify}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.resendBlock}>
        <Text style={typography.body}>Didn&apos;t get the email?</Text>
        <Pressable
          accessibilityRole="button"
          disabled={secondsLeft > 0}
          onPress={() => {
            void handleResend();
          }}>
          <Text
            style={[
              typography.link,
              styles.underline,
              secondsLeft > 0 && styles.resendDisabled,
            ]}>
            Resend email
          </Text>
        </Pressable>
        {secondsLeft > 0 ? (
          <Text style={typography.caption}>Resend in {formatTime(secondsLeft)}</Text>
        ) : null}
      </View>

      <View style={styles.cta}>
        <Button
          label="Verify Code"
          loading={loading}
          disabled={code.length !== 8}
          onPress={() => verify(code)}
        />
        <Button
          label="I've confirmed — Log in"
          variant="text"
          onPress={() => {
            clearPendingAccount();
            router.replace('/(auth)/login');
          }}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: -spacing.md,
  },
  email: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
    fontWeight: undefined,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  hintStrong: {
    fontFamily: typography.link.fontFamily,
    color: colors.textPrimary,
  },
  hintSecondary: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  error: {
    ...typography.caption,
    color: colors.error,
  },
  resendBlock: {
    gap: spacing.xs,
  },
  resendDisabled: {
    color: colors.textSecondary,
    textDecorationLine: 'none',
  },
  cta: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
});
