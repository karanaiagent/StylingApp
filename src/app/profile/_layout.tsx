import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { colors } from '@/theme/tokens';

export default function ProfileLayout() {
  return (
    <RequireAuth>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="edit" />
        <Stack.Screen name="style" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="notification-prefs" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="subscription" />
        <Stack.Screen name="about" />
        <Stack.Screen name="change-password" />
        <Stack.Screen name="password-updated" options={{ gestureEnabled: false }} />
      </Stack>
    </RequireAuth>
  );
}
