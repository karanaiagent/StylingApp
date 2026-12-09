import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { OrDivider } from '@/components/ui/OrDivider';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PasswordRules } from '@/components/ui/PasswordRules';
import { SocialButton } from '@/components/ui/SocialButton';
import { showAlert } from '@/lib/alert';
import { signInWithEmail, signUpWithEmail } from '@/lib/api/auth';
import { validateEmail, validateFullName, validatePassword } from '@/lib/validation';
import { useAuthStore } from '@/stores/auth';
import { colors, spacing, typography } from '@/theme/tokens';

export default function SignUpScreen() {
  const router = useRouter();
  const stageSignupCredentials = useAuthStore((s) => s.stageSignupCredentials);
  const confirmPendingAccount = useAuthStore((s) => s.confirmPendingAccount);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const nameError =
    touched.name || submitted ? validateFullName(fullName) : null;
  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const passwordError =
    touched.password || submitted ? validatePassword(password) : null;
  const showRules = password.length > 0;

  const handleSubmit = async () => {
    setSubmitted(true);
    setBannerError(null);
    const n = validateFullName(fullName);
    const e = validateEmail(email);
    const p = validatePassword(password);
    if (n || e || p) return;

    setLoading(true);
    try {
      const trimmedEmail = email.trim();
      const trimmedName = fullName.trim();
      // Stage locally — wardrobe wipe waits until OTP confirm.
      stageSignupCredentials(trimmedEmail, password, trimmedName);

      const result = await signUpWithEmail({
        email: trimmedEmail,
        password,
        fullName: trimmedName,
      });

      if (!result.ok) {
        setBannerError(result.error);
        return;
      }

      // Confirm-email OFF → session comes back immediately.
      if (result.data.session?.user) {
        confirmPendingAccount(result.data.session.user);
        router.replace('/(auth)/account-created');
        return;
      }

      // Confirm-email OFF but no session (or identity already exists): sign in with
      // the same password so we skip the OTP / magic-link screen.
      if (result.data.user) {
        const login = await signInWithEmail({
          email: trimmedEmail,
          password,
        });
        if (login.ok) {
          confirmPendingAccount(login.data.user);
          router.replace('/(auth)/account-created');
          return;
        }
        // Could not auto sign-in — user can log in manually.
        showAlert(
          'Account ready',
          'Your account was created. Please log in with this email and password.',
        );
        router.replace('/(auth)/login');
        return;
      }

      // Confirm-email still ON in Dashboard — fall back to verify screen.
      router.push({
        pathname: '/(auth)/verify',
        params: { email: trimmedEmail, type: 'signup' },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (provider: 'google' | 'apple') => {
    showAlert(
      provider === 'google' ? 'Google sign-in' : 'Apple sign-in',
      'Social sign-in will be wired after email Auth is stable. Use email for now.',
    );
  };

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Start your journey to smarter, more personal styling."
      footer={
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/(auth)/login')}
          style={styles.footerRow}>
          <Text style={typography.body}>Already have an account? </Text>
          <Text style={[typography.link, styles.underline]}>Log in</Text>
        </Pressable>
      }>
      <Input
        label="Full Name"
        placeholder="Enter your full name"
        value={fullName}
        onChangeText={setFullName}
        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
        error={nameError}
        autoCapitalize="words"
        textContentType="name"
        returnKeyType="next"
      />
      <Input
        label="Email Address"
        placeholder="Enter your email address"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched((t) => ({ ...t, email: true }))}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <View style={styles.passwordBlock}>
        <PasswordInput
          label="Password"
          placeholder="Create a password"
          value={password}
          onChangeText={setPassword}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={passwordError}
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
        {showRules ? <PasswordRules password={password} /> : null}
      </View>

      {bannerError ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{bannerError} </Text>
          <Pressable onPress={() => router.push('/(auth)/login')}>
            <Text style={[typography.link, styles.underline]}>Log in instead</Text>
          </Pressable>
        </View>
      ) : null}

      <Button label="Create Account" loading={loading} onPress={handleSubmit} />

      <OrDivider />

      <SocialButton provider="google" disabled={loading} onPress={() => handleOAuth('google')} />
      <SocialButton provider="apple" disabled={loading} onPress={() => handleOAuth('apple')} />

      <Text style={styles.consent}>
        By creating an account, you agree to the{' '}
        <Text
          style={styles.consentLink}
          onPress={() => Linking.openURL('https://stylemuse.app/terms')}>
          Terms of Service
        </Text>{' '}
        and{' '}
        <Text
          style={styles.consentLink}
          onPress={() => Linking.openURL('https://stylemuse.app/privacy')}>
          Privacy Policy
        </Text>
      </Text>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  passwordBlock: {
    gap: spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
  consent: {
    ...typography.caption,
    textAlign: 'center',
  },
  consentLink: {
    ...typography.caption,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
  },
  banner: {
    backgroundColor: colors.backgroundMuted,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  bannerText: {
    ...typography.caption,
    color: colors.error,
  },
});
