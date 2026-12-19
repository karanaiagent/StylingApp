import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { RequireOnboarding } from '@/components/auth/RequireOnboarding';
import { useAuthStore } from '@/stores/auth';
import { colors, fonts } from '@/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

function TabIcon({
  focused,
  color,
  size,
  outline,
  filled,
}: {
  focused: boolean;
  color: string;
  size: number;
  outline: IconName;
  filled: IconName;
}) {
  return (
    <Ionicons
      name={focused ? filled : outline}
      size={size}
      color={focused ? colors.textPrimary : color}
    />
  );
}

export default function TabsLayout() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  // Belt-and-suspenders with root Stack.Protected (P2-2).
  if (!hasHydrated) {
    return null;
  }
  if (!isLoggedIn) {
    return <Redirect href="/(auth)/splash" />;
  }

  return (
    <RequireOnboarding>
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.divider,
          height: 64,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemiBold,
          fontSize: 11,
        },
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              focused={focused}
              color={String(color)}
              size={size}
              outline="home-outline"
              filled="home"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="looks"
        options={{
          title: 'Looks',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              focused={focused}
              color={String(color)}
              size={size}
              outline="sparkles-outline"
              filled="sparkles"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="camera"
        options={{
          title: '',
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: focused ? colors.textPrimary : colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
                borderWidth: focused ? 3 : 0,
                borderColor: colors.cream,
                transform: [{ scale: focused ? 1.06 : 1 }],
              }}>
              <Ionicons name="camera" size={24} color={colors.ctaText} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: 'Wardrobe',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              focused={focused}
              color={String(color)}
              size={size}
              outline="shirt-outline"
              filled="shirt"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              focused={focused}
              color={String(color)}
              size={size}
              outline="person-outline"
              filled="person"
            />
          ),
        }}
      />
      </Tabs>
    </RequireOnboarding>
  );
}
