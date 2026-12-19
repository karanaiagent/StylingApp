import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { colors } from '@/theme/tokens';

export default function UploadLayout() {
  return (
    <RequireAuth>
      <RequireOnboarding>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="first" />
          <Stack.Screen name="daily" />
          <Stack.Screen name="camera" />
          <Stack.Screen name="preview" />
          <Stack.Screen name="analyzing" options={{ gestureEnabled: false }} />
          <Stack.Screen name="logged" options={{ gestureEnabled: false }} />
          <Stack.Screen name="adding" />
          <Stack.Screen name="progress" />
          <Stack.Screen name="complete" />
          <Stack.Screen name="remix-ready" options={{ gestureEnabled: false }} />
        </Stack>
      </RequireOnboarding>
    </RequireAuth>
  );
}
