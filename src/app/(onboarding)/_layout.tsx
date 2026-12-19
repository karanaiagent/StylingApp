import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { colors } from '@/theme/tokens';

export default function OnboardingLayout() {
  return (
    <RequireAuth>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="skin-intro" />
        <Stack.Screen name="capture" />
        <Stack.Screen name="review" />
        <Stack.Screen name="analyzing" options={{ gestureEnabled: false }} />
        <Stack.Screen name="result" />
        <Stack.Screen name="confirm-tone" />
        <Stack.Screen name="palette" />
        <Stack.Screen name="metal" />
        <Stack.Screen name="body-shape" />
        <Stack.Screen name="location" />
        <Stack.Screen name="dress-code" />
        <Stack.Screen name="style-personality" />
        <Stack.Screen name="creating-dna" options={{ gestureEnabled: false }} />
        <Stack.Screen name="style-dna" options={{ gestureEnabled: false }} />
      </Stack>
    </RequireAuth>
  );
}
