import { useEffect, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  PermissionScreen,
  permissionVisualStyles as vs,
} from '@/components/feature/PermissionScreen';
import { getPermissionStatus, openSettings, type PermissionType } from '@/lib/permissions';
import { safeBack } from '@/lib/nav';
import { colors } from '@/theme/tokens';

function copyFor(type: PermissionType) {
  if (type === 'photos') {
    return {
      title: 'Photo Access Needed',
      body: 'Please enable photo library access in your device settings to continue uploading outfits.',
      select: 'Photos',
      image: require('@/assets/images/look/outfit-sample-1.jpg'),
      icon: 'images-outline' as const,
    };
  }
  if (type === 'notifications') {
    return {
      title: 'Notifications Are Off',
      body: 'Please enable notifications in your device settings to get your 7 AM look and weekly recap.',
      select: 'Notifications',
      image: require('@/assets/images/look/hero-daily.jpg'),
      icon: 'notifications-outline' as const,
    };
  }
  return {
    title: 'Camera Access Needed',
    body: 'Please enable it in your device settings to continue scanning outfits and outfit captures.',
    select: 'Camera',
    image: require('@/assets/images/skin-intro.jpg'),
    icon: 'camera-outline' as const,
  };
}

function stepsFor(type: PermissionType) {
  const label = copyFor(type).select;
  if (Platform.OS === 'android') {
    return [
      '1. Open Settings',
      '2. Apps',
      '3. StyleMuse',
      `4. Permissions > ${label} > Allow`,
    ];
  }
  return [
    '1. Open Settings',
    '2. Tap Privacy & Security',
    `3. Select ${label}`,
    '4. Turn on access for StyleMuse',
  ];
}

export default function PermissionDeniedScreen() {
  const router = useRouter();
  const { type, next } = useLocalSearchParams<{ type?: string; next?: string }>();
  const permissionType: PermissionType =
    type === 'photos' || type === 'notifications' ? type : 'camera';
  const nextRoute =
    typeof next === 'string' && next
      ? next
      : permissionType === 'photos'
        ? '/upload/first'
        : permissionType === 'notifications'
          ? '/(tabs)/home'
          : '/(onboarding)/capture';
  const copy = copyFor(permissionType);
  const steps = stepsFor(permissionType);
  const [openingSettings, setOpeningSettings] = useState(false);

  useEffect(() => {
    const check = async () => {
      const status = await getPermissionStatus(permissionType);
      if (status === 'granted' || status === 'limited') {
        router.replace(nextRoute as any);
      }
    };
    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => sub.remove();
  }, [permissionType, nextRoute, router]);

  return (
    <PermissionScreen
      title={copy.title}
      body={copy.body}
      primaryLabel="Go to Settings"
      primaryLoading={openingSettings}
      onPrimary={() => {
        if (openingSettings) return;
        setOpeningSettings(true);
        void openSettings().finally(() => setOpeningSettings(false));
      }}
      secondaryLabel="Ask Later"
      onSecondary={() => safeBack(nextRoute)}
      fallbackHref={nextRoute}
      illustration={
        <View style={vs.ring}>
          <Image source={copy.image} style={vs.photo} contentFit="cover" blurRadius={2} />
          <View style={vs.badge}>
            <Ionicons name={copy.icon} size={20} color={colors.primary} />
          </View>
          <View style={vs.warnBadge}>
            <Text style={{ color: colors.ctaText, fontWeight: '700' }}>!</Text>
          </View>
        </View>
      }>
      <View style={vs.stepsCard}>
        <View style={vs.stepsHeader}>
          <Ionicons name="settings-outline" size={16} color={colors.primary} />
          <Text style={vs.stepsTitle}>How to enable:</Text>
        </View>
        {steps.map((step) => (
          <Text key={step} style={vs.stepText}>
            {step}
          </Text>
        ))}
      </View>
    </PermissionScreen>
  );
}
