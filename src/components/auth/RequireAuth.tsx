import { Redirect } from 'expo-router';
import type { PropsWithChildren } from 'react';

import { useAuthStore } from '@/stores/auth';

/**
 * Nested-stack guard (P2-2). Root `Stack.Protected` is the primary gate;
 * this covers stack layouts that may still mount via a deep link.
 */
export function RequireAuth({ children }: PropsWithChildren) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  if (!hasHydrated) return null;
  if (!isLoggedIn) return <Redirect href="/(auth)/splash" />;
  return children;
}
