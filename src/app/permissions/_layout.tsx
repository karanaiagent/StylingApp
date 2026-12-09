import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { colors } from '@/theme/tokens';

export default function PermissionsLayout() {
  return (
    <RequireAuth>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </RequireAuth>
  );
}
