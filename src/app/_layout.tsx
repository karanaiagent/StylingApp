import {
  CormorantGaramond_600SemiBold,
  CormorantGaramond_600SemiBold_Italic,
} from '@expo-google-fonts/cormorant-garamond';
import {
  Manrope_400Regular,
  Manrope_600SemiBold,
} from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { SupabaseBootstrap } from '@/components/auth/SupabaseBootstrap';
import { NotificationsBootstrap } from '@/components/notifications/NotificationsBootstrap';
import { useAuthStore } from '@/stores/auth';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    CormorantGaramond_600SemiBold,
    CormorantGaramond_600SemiBold_Italic,
    Manrope_400Regular,
    Manrope_600SemiBold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />
      <SupabaseBootstrap />
      <NotificationsBootstrap />
      <RootNavigator />
    </>
  );
}

/**
 * P2-2 — client-side auth gate for deep links.
 * Logged-out users can only reach index + (auth). Everything else redirects to splash.
 * (auth) stays open so signup/verify/account-created still work mid-flow.
 */
function RootNavigator() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  // Avoid bouncing to splash before persist rehydrates a real session.
  if (!hasHydrated) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />

      <Stack.Protected guard={isLoggedIn} redirectTo="/(auth)/splash">
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="upload" />
        <Stack.Screen name="journal" />
        <Stack.Screen name="look" />
        <Stack.Screen name="permissions" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="wardrobe" />
        <Stack.Screen name="report" />
      </Stack.Protected>
    </Stack>
  );
}
