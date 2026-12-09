import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  PermissionScreen,
  permissionVisualStyles as vs,
} from '@/components/feature/PermissionScreen';
import { requestPermission } from '@/lib/permissions';
import { safeBack } from '@/lib/nav';

const GRID = [
  require('@/assets/images/look/outfit-sample-1.jpg'),
  require('@/assets/images/look/outfit-sample-2.jpg'),
  require('@/assets/images/look/outfit-sample-3.jpg'),
  require('@/assets/images/look/outfit-sample-4.jpg'),
  require('@/assets/images/look/outfit-sample-5.jpg'),
  require('@/assets/images/look/hero-casual.jpg'),
  require('@/assets/images/look/hero-weekend.jpg'),
  require('@/assets/images/look/hero-work.jpg'),
  require('@/assets/images/look/hero-date.jpg'),
];

export default function PhotosPermissionScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const nextRoute = typeof next === 'string' && next ? next : '/upload/first';
  const [loading, setLoading] = useState(false);

  const allow = async () => {
    setLoading(true);
    try {
      const status = await requestPermission('photos');
      // iOS limited access still lets the picker work — treat as success.
      if (status === 'granted' || status === 'limited') {
        router.replace(nextRoute as any);
        return;
      }
      router.replace(
        `/permissions/denied?type=photos&next=${encodeURIComponent(nextRoute)}` as any,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <PermissionScreen
      title="Allow Photo Library Access"
      body="Let us access your gallery so you can upload outfits, save looks, and build your wardrobe."
      primaryLabel="Allow"
      onPrimary={allow}
      primaryLoading={loading}
      onSecondary={() => safeBack(nextRoute)}
      fallbackHref={nextRoute}
      illustration={
        <View style={vs.gridTile}>
          {[0, 1, 2].map((row) => (
            <View key={row} style={vs.gridRow}>
              {[0, 1, 2].map((col) => {
                const src = GRID[row * 3 + col]!;
                return (
                  <View key={`${row}-${col}`} style={vs.gridCell}>
                    <Image source={src} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      }
    />
  );
}
