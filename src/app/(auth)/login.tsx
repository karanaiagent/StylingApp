import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { OrDivider } from '@/components/ui/OrDivider';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { SocialButton } from '@/components/ui/SocialButton';
import { showAlert } from '@/lib/alert';
import { signInWithEmail } from '@/lib/api/auth';
import { restoreSignedInUser, syncOnboardingToCloud } from '@/lib/api/user-data';
import { validateEmail } from '@/lib/validation';
import { useAuthStore } from '@/stores/auth';
import { STEP_ROUTES, useOnboardingStore } from '@/stores/onboarding';
import { spacing, typography } from '@/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const applySupabaseUser = useAuthStore((s) => s.applySupabaseUser);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const passwordError =
    (touched.password || submitted) && !password ? 'Password is required' : null;
  const fieldError = authError ? authError : null;

  const goAfterLogin = () => {
    const onboarding = useOnboardingStore.getState();
    if (onboarding.scanMode === 'retake') {
      const href =
        onboarding.step === 'done'
          ? '/(onboarding)/skin-intro'
          : STEP_ROUTES[onboarding.step];
      router.replace(href as any);
      return;
    }
    if (onboarding.step === 'done' || onboarding.hasCompletedStyleDna()) {
      if (onboarding.step !== 'done') {
        useOnboardingStore.setState({ step: 'done' });
      }
      void syncOnboardingToCloud();
      router.replace('/(tabs)/home');
      return;
    }
    if (onboarding.analysis?.skin_tone && (onboarding.step === 'skin_intro' || onboarding.step === 'capture' || onboarding.step === 'review' || onboarding.step === 'analyzing')) {
      useOnboardingStore.setState({ step: 'result' });
      router.replace('/(onboarding)/result');
      return;
    }
    if (onboarding.step !== 'skin_intro') {
      router.replace(STEP_ROUTES[onboarding.step] as any);
      return;
    }
    router.replace('/(onboarding)/skin-intro');
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    setAuthError(null);
    if (validateEmail(email) || !password) return;

    setLoading(true);
    try {
      const result = await signInWithEmail({ email, password });
      if (!result.ok) {
        setAuthError(result.error);
        return;
      }
      applySupabaseUser(result.data.user);
      await restoreSignedInUser();
      goAfterLogin();
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = () => {
    showAlert(
      'Social sign-in',
      'Google / Apple sign-in will be wired after email Auth is stable. Use email for now.',
    );
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Good to see you again."
      footer={
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/(auth)/sign-up')}
          style={styles.footerRow}>
          <Text style={typography.body}>Don&apos;t have an account? </Text>
          <Text style={[typography.link, styles.underline]}>Sign up</Text>
        </Pressable>
      }>
      <Input
        label="Email Address"
        placeholder="Enter your email address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setAuthError(null);
        }}
        onBlur={() => setTouched((t) => ({ ...t, email: true }))}
        error={emailError ?? (fieldError && !passwordError ? fieldError : null)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <View style={styles.passwordBlock}>
        <PasswordInput
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            setAuthError(null);
          }}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={passwordError ?? fieldError}
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            router.push({
              pathname: '/(auth)/forgot-password',
              params: { email: email.trim() },
            })
          }
          style={styles.forgot}>
          <Text style={[typography.link, styles.underline]}>Forgot password?</Text>
        </Pressable>
      </View>

      <Button label="Log In" loading={loading} onPress={handleSubmit} />

      <OrDivider />

      <SocialButton provider="google" disabled={loading} onPress={handleOAuth} />
      <SocialButton provider="apple" disabled={loading} onPress={handleOAuth} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  passwordBlock: {
    gap: spacing.sm,
  },
  forgot: {
    alignSelf: 'flex-end',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
