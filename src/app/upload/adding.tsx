import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { showAlert } from '@/lib/alert';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { ItemTagError } from '@/lib/outfit-analysis';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function AddingToCollectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ uri?: string; flow?: string; queue?: string }>();
  const uri = typeof params.uri === 'string' ? params.uri : '';
  const addOutfit = useWardrobeStore((s) => s.addOutfit);
  const startRemixGeneration = useWardrobeStore((s) => s.startRemixGeneration);
  const [dot, setDot] = useState(0);
  const float = useSharedValue(0);

  const queue = useMemo(() => {
    if (typeof params.queue !== 'string' || !params.queue) return [] as string[];
    try {
      const parsed = JSON.parse(params.queue);
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [] as string[];
    }
  }, [params.queue]);

  useEffect(() => {
    float.value = withRepeat(
      withSequence(withTiming(-8, { duration: 700 }), withTiming(0, { duration: 700 })),
      -1,
      false,
    );
  }, [float]);

  useEffect(() => {
    const id = setInterval(() => setDot((d) => (d + 1) % 3), 400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!uri) {
      router.replace('/upload/first');
      return;
    }

    let cancelled = false;
    const run = async () => {
      await new Promise((r) => setTimeout(r, 400));
      if (cancelled) return;

      try {
        if (useWardrobeStore.getState().outfits.length < FIRST_UPLOAD_TARGET) {
          await addOutfit(uri);
        }

        // Process remaining queued gallery images (never past the item target).
        const rest = queue.filter((item) => item !== uri);
        for (const nextUri of rest) {
          if (cancelled) return;
          if (useWardrobeStore.getState().outfits.length >= FIRST_UPLOAD_TARGET) break;
          await addOutfit(nextUri);
        }
      } catch (error) {
        if (cancelled) return;
        const message =
          error instanceof ItemTagError
            ? error.message
            : error instanceof Error
              ? error.message
              : 'Could not add this clothing item.';
        showAlert('Check this photo', message);
        router.replace('/upload/progress');
        return;
      }

      const finalCount = useWardrobeStore.getState().outfits.length;
      if (finalCount >= FIRST_UPLOAD_TARGET) {
        void startRemixGeneration();
        router.replace('/upload/complete');
        return;
      }

      router.replace('/upload/progress');
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [addOutfit, queue, router, startRemixGeneration, uri]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: float.value }],
  }));

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={styles.header}>
        <View style={styles.spacer} />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/upload/progress')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Animated.View style={[styles.polaroid, cardStyle]}>
          {uri ? (
            <Image source={{ uri }} style={styles.image} contentFit="cover" />
          ) : (
            <View style={styles.fallback} />
          )}
          <Text style={styles.uploadLabel}>↑ UPLOADING</Text>
        </Animated.View>
        <Text style={styles.title}>Adding to your collection...</Text>
        <Text style={styles.body}>This won&apos;t take long.</Text>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, dot === i && styles.dotActive]} />
          ))}
        </View>
        <ActivityIndicator color={colors.gold} style={{ marginTop: spacing.lg }} />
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
    justifyContent: 'flex-end',
  },
  spacer: { flex: 1 },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  polaroid: {
    width: 180,
    height: 220,
    backgroundColor: colors.background,
    borderRadius: radii.card,
    padding: spacing.sm,
    paddingBottom: spacing.xxl,
    marginBottom: spacing.xl,
    shadowColor: '#272421',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  image: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: colors.cream,
  },
  fallback: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    backgroundColor: colors.cream,
  },
  uploadLabel: {
    marginTop: spacing.sm,
    textAlign: 'center',
    ...typography.eyebrow,
    fontSize: 11,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.goldMuted,
  },
  dotActive: {
    backgroundColor: colors.gold,
  },
});
