import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { colors } from '@/theme/tokens';

export default function LookLayout() {
  return (
    <RequireAuth>
      <RequireOnboarding>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="today" />
          <Stack.Screen name="alternate" />
          <Stack.Screen name="occasion" />
          <Stack.Screen name="finalized" options={{ gestureEnabled: false }} />
          <Stack.Screen name="saved" />
          <Stack.Screen name="[id]" />
        </Stack>
      </RequireOnboarding>
    </RequireAuth>
  );
}
