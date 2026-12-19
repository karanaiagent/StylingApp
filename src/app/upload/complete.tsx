import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { REMIX_LOOK_COUNT } from '@/lib/constants';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function UploadCompleteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const outfits = useWardrobeStore((s) => s.outfits);
  const remixStatus = useWardrobeStore((s) => s.remixStatus);
  const remixError = useWardrobeStore((s) => s.remixError);
  const startRemixGeneration = useWardrobeStore((s) => s.startRemixGeneration);
  const scale = useSharedValue(0.92);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(withTiming(1.05, { duration: 700 }), withTiming(0.95, { duration: 700 })),
      -1,
      true,
    );
  }, [scale]);

  useEffect(() => {
    void startRemixGeneration();
  }, [startRemixGeneration]);

  useEffect(() => {
    if (remixStatus !== 'ready' && remixStatus !== 'review') return;
    const id = setTimeout(() => {
      router.replace('/upload/remix-ready');
    }, 900);
    return () => clearTimeout(id);
  }, [remixStatus, router]);

  const giftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Animated.View style={[styles.gift, giftStyle]}>
          <Ionicons name="gift-outline" size={42} color={colors.gold} />
        </Animated.View>
        <Text style={styles.badge}>{outfits.length} ITEMS UPLOADED SUCCESSFULLY</Text>
        <Text style={styles.title}>You&apos;re All Set!</Text>
        <Text style={styles.body}>
          {remixError
            ? remixError
            : `We're creating the first look from your uploaded items. You can review it before the other ${REMIX_LOOK_COUNT - 1} looks are generated.`}
        </Text>

        <View style={styles.thumbs}>
          {outfits.slice(0, 5).map((outfit) => (
            <Image
              key={outfit.id}
              source={{ uri: outfit.uri }}
              style={styles.thumb}
              contentFit="cover"
            />
          ))}
        </View>

        <Text style={styles.preparing}>Preparing your personalized looks...</Text>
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
    alignItems: 'flex-end',
  },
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
  gift: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  badge: {
    ...typography.eyebrow,
    color: '#6B8F71',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 32,
    lineHeight: 38,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    maxWidth: 300,
  },
  thumbs: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    backgroundColor: colors.cream,
  },
  preparing: {
    ...typography.caption,
    marginTop: spacing.xl,
  },
});
