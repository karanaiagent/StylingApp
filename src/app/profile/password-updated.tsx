import { useRouter } from 'expo-router';

import { SuccessScreen } from '@/components/ui/SuccessScreen';

export default function PasswordUpdatedScreen() {
  const router = useRouter();

  return (
    <SuccessScreen
      title="Password updated"
      body="Your password has been changed successfully."
      ctaLabel="Done"
      onCta={() => {
        if (router.canDismiss()) {
          router.dismissTo('/(auth)/splash');
        } else {
          router.replace('/(auth)/splash');
        }
      }}
    />
  );
}
