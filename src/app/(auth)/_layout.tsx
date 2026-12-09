import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="splash" options={{ animation: 'fade' }} />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="login" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="verify" />
      <Stack.Screen name="new-password" />
      <Stack.Screen name="account-created" options={{ gestureEnabled: false }} />
      <Stack.Screen name="password-changed" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
