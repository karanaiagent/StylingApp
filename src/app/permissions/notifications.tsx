import { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  PermissionScreen,
  permissionVisualStyles as vs,
} from '@/components/feature/PermissionScreen';
import { syncDevicePushToken } from '@/lib/api/push-tokens';
import { requestPermission } from '@/lib/permissions';
import { useNotificationsStore } from '@/stores/notifications';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors } from '@/theme/tokens';

export default function NotificationsPermissionScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const setStep = useOnboardingStore((s) => s.setStep);
  const syncSchedules = useNotificationsStore((s) => s.syncSchedules);
  const nextRoute = typeof next === 'string' && next ? next : '/(tabs)/home';
  const [loading, setLoading] = useState(false);

  const finish = async (request: boolean) => {
    setLoading(true);
    try {
      if (request) {
        const status = await requestPermission('notifications');
        if (status === 'denied') {
          router.replace(
            `/permissions/denied?type=notifications&next=${encodeURIComponent(nextRoute)}` as any,
          );
          return;
        }
        await syncSchedules();
        await syncDevicePushToken();
      }
      setStep('done');
      router.replace(nextRoute as any);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PermissionScreen
      title="Stay on Track"
      body="Allow notifications to sync with your 7 AM look, style tips, and weekly recap to stay on top of your wardrobe."
      primaryLabel="Allow Notifications"
      onPrimary={() => finish(true)}
      primaryLoading={loading}
      secondaryLabel="Not now"
      onSecondary={() => finish(false)}
      hideBack
      fallbackHref="/(tabs)/home"
      illustration={
        <View style={vs.ring}>
          <Image
            source={require('@/assets/images/look/hero-daily.jpg')}
            style={vs.photo}
            contentFit="cover"
            blurRadius={1.5}
          />
          <View style={vs.badge}>
            <Ionicons name="notifications" size={20} color={colors.primary} />
          </View>
        </View>
      }>
      <View style={vs.previewCard}>
        <View style={vs.previewIcon}>
          <Ionicons name="time-outline" size={18} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={vs.previewTitle}>7:00 AM</Text>
          <Text style={vs.previewBody}>Your daily look is ready!</Text>
        </View>
      </View>
    </PermissionScreen>
  );
}
