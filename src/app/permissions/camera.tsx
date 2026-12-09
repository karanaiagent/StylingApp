import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  PermissionScreen,
  permissionVisualStyles as vs,
} from '@/components/feature/PermissionScreen';
import { requestPermission } from '@/lib/permissions';
import { safeBack } from '@/lib/nav';
import { colors } from '@/theme/tokens';

export default function CameraPermissionScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const nextRoute = typeof next === 'string' && next ? next : '/(onboarding)/capture';
  const [loading, setLoading] = useState(false);

  const allow = async () => {
    setLoading(true);
    try {
      const status = await requestPermission('camera');
      if (status === 'granted') {
        router.replace(nextRoute as any);
        return;
      }
      router.replace(
        `/permissions/denied?type=camera&next=${encodeURIComponent(nextRoute)}` as any,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PermissionScreen
      title="Allow Camera Access"
      body="We use your camera to help you scan your items, capture outfits, and receive real-time style recommendations."
      primaryLabel="Allow"
      onPrimary={allow}
      primaryLoading={loading}
      onSecondary={() => safeBack('/(onboarding)/skin-intro')}
      fallbackHref="/(onboarding)/skin-intro"
      illustration={
        <View style={vs.ring}>
          <Image
            source={require('@/assets/images/skin-intro.jpg')}
            style={vs.photo}
            contentFit="cover"
            blurRadius={2}
          />
          <View style={vs.badge}>
            <Ionicons name="camera-outline" size={20} color={colors.primary} />
          </View>
        </View>
      }
    />
  );
}
