import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { colors } from '@/theme/tokens';

export default function JournalLayout() {
  return (
    <RequireAuth>
      <RequireOnboarding>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="[logId]" />
          <Stack.Screen name="suggested" />
        </Stack>
      </RequireOnboarding>
    </RequireAuth>
  );
}
