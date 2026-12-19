import { Stack } from 'expo-router';

import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { colors } from '@/theme/tokens';

export default function WardrobeStackLayout() {
  return (
    <RequireAuth>
      <RequireOnboarding>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}>
          <Stack.Screen name="apparel" />
          <Stack.Screen name="bags-shoes" />
          <Stack.Screen name="jewellery" />
          <Stack.Screen name="item/[id]" />
          <Stack.Screen name="add" />
          <Stack.Screen name="insights" />
          <Stack.Screen name="shop/[gapId]" />
          <Stack.Screen name="wishlist" />
          <Stack.Screen name="new-item" />
        </Stack>
      </RequireOnboarding>
    </RequireAuth>
  );
}
