import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function OutfitPreviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ uri?: string; flow?: string; queue?: string }>();
  const uri = typeof params.uri === 'string' ? params.uri : '';
  const flow = params.flow === 'daily' ? 'daily' : 'first';
  const [loading, setLoading] = useState(false);

  const handleUse = async () => {
    if (!uri) return;
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 350));
      if (flow === 'daily') {
        router.replace({
          pathname: '/upload/daily',
          params: { uri },
        });
        return;
      }
      router.replace({
        pathname: '/upload/adding',
        params: {
          uri,
          flow,
          queue: typeof params.queue === 'string' ? params.queue : '',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.bottomCta }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <Text style={styles.title}>Does this look good?</Text>
      <Text style={styles.body}>
        {flow === 'daily'
          ? 'Make sure your full outfit is visible and clean.'
          : 'Make sure this photo shows one clothing item clearly.'}
      </Text>

      <View style={styles.preview}>
        {uri ? (
          <Image source={{ uri }} style={styles.image} contentFit="cover" />
        ) : (
          <View style={styles.fallback} />
        )}
      </View>

      <View style={styles.actions}>
        <Button label="Use This Photo" loading={loading} onPress={handleUse} />
        <Button
          label="Retake"
          variant="text"
          icon="camera-outline"
          onPress={() =>
            router.replace({
              pathname: '/upload/camera',
              params: { flow },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    marginTop: spacing.md,
  },
  body: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  preview: {
    flex: 1,
    borderRadius: radii.photo,
    overflow: 'hidden',
    backgroundColor: colors.cream,
    maxHeight: 480,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  actions: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
});
