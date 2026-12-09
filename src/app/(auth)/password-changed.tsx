import { useRouter } from 'expo-router';

import { SuccessScreen } from '@/components/ui/SuccessScreen';

export default function PasswordChangedScreen() {
  const router = useRouter();

  return (
    <SuccessScreen
      title="Password changed"
      body="Your password has been updated successfully. You can now log in with your new password."
      ctaLabel="Go to Login"
      onCta={() => router.replace('/(auth)/login')}
    />
  );
}
