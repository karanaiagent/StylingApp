import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { colors } from '@/theme/tokens';

export default function ReportLayout() {
  return (
    <RequireAuth>
      <RequireOnboarding>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
      </RequireOnboarding>
    </RequireAuth>
  );
}
