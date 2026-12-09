import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AuthScreen } from '@/components/ui/AuthScreen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { sendPasswordResetOtp } from '@/lib/api/auth';
import { validateEmail } from '@/lib/validation';
import { colors, typography } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const emailError = touched || submitted ? validateEmail(email) : null;

  const handleSend = async () => {
    setSubmitted(true);
    setBannerError(null);
    if (validateEmail(email)) return;

    setLoading(true);
    try {
      const result = await sendPasswordResetOtp(email);
      // Always continue on valid email — do not reveal if account exists.
      if (!result.ok) {
        // Still navigate for unknown-user cases that Supabase soft-fails;
        // only block on hard config/network errors.
        if (result.error.toLowerCase().includes('supabase is not configured')) {
          setBannerError(result.error);
          return;
        }
      }
      router.push({
        pathname: '/(auth)/verify',
        params: { email: email.trim(), type: 'recovery' },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Forgot password?"
      subtitle="Enter the email address linked to your account and we'll send you a verification code."
      footer={
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/(auth)/login')}
          style={styles.footerRow}>
          <Text style={[typography.link, styles.underline]}>Back to Log In</Text>
        </Pressable>
      }>
      <Input
        label="Email Address"
        placeholder="Enter your email address"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched(true)}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="done"
        onSubmitEditing={handleSend}
      />
      {bannerError ? <Text style={styles.error}>{bannerError}</Text> : null}
      <Button label="Send Code" loading={loading} onPress={handleSend} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    alignItems: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
  error: {
    ...typography.caption,
    color: colors.error,
  },
});
