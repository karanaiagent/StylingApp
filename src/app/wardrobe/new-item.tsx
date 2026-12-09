import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { buildLooksAroundItem } from '@/lib/gap-looks';
import { safeBack } from '@/lib/nav';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

export default function NewItemAddedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ ids?: string; unlocks?: string; name?: string }>();
  const itemIds = (typeof params.ids === 'string' ? params.ids : '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const unlocks = Number(params.unlocks || 0) || 0;
  const name = typeof params.name === 'string' ? params.name : 'your new piece';

  const outfits = useWardrobeStore((s) => s.outfits);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const revision = `${outfits.length}:${manualItems.length}:${deletedItemIds.length}`;

  const [ready, setReady] = useState(false);
  const scale = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withDelay(120, withSpring(1, { damping: 12 }));
    const id = setTimeout(() => setReady(true), 450);
    return () => clearTimeout(id);
  }, [scale]);

  const itemIdsKey = itemIds.join(',');
  const looks = useMemo(() => {
    void revision;
    const ids = itemIdsKey.split(',').filter(Boolean);
    const closet = useWardrobeStore.getState().closetItems();
    const hero =
      closet.find((item) => ids.includes(item.id)) ||
      closet.find((item) => item.label === name) ||
      closet[0];
    if (!hero) return [];
    return buildLooksAroundItem(hero, closet, 4);
  }, [revision, itemIdsKey, name]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/(tabs)/wardrobe')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.badge, badgeStyle]}>
          <Ionicons name="checkmark" size={36} color={colors.ctaText} />
          <Ionicons name="sparkles" size={14} color={colors.gold} style={styles.sparkleA} />
          <Ionicons name="heart" size={12} color={colors.gold} style={styles.sparkleB} />
        </Animated.View>

        <Text style={styles.title}>New Item Added</Text>
        <Text style={styles.body}>
          You&apos;ve unlocked {unlocks || looks.length * 2} more outfit combinations with your{' '}
          {name}.
        </Text>

        <View style={styles.lookRow}>
          {!ready
            ? [0, 1, 2, 3].map((index) => <View key={`sk-${index}`} style={styles.lookSkeleton} />)
            : looks.map((look) => (
                <View key={look.id} style={styles.lookCard}>
                  <View style={styles.lookImageWrap}>
                    {look.imageUris[0] ? (
                      <Image
                        source={{ uri: look.imageUris[0] }}
                        style={styles.lookImage}
                        contentFit="cover"
                      />
                    ) : null}
                  </View>
                  <Text style={styles.lookCaption}>{look.caption}</Text>
                </View>
              ))}
        </View>

        <Button
          label="See Your New Looks"
          onPress={() => router.replace('/(tabs)/looks' as any)}
          style={{ marginTop: spacing.xl }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
  },
  iconBtn: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sparkleA: { position: 'absolute', top: 8, right: 10 },
  sparkleB: { position: 'absolute', bottom: 12, left: 12 },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  lookRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.lg,
  },
  lookCard: {
    flex: 1,
    gap: spacing.sm,
  },
  lookImageWrap: {
    aspectRatio: 0.72,
    borderRadius: radii.card,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  lookImage: { width: '100%', height: '100%' },
  lookCaption: {
    fontFamily: fonts.fieldTitle,
    fontSize: 9,
    letterSpacing: 0.6,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  lookSkeleton: {
    flex: 1,
    aspectRatio: 0.72,
    borderRadius: radii.card,
    backgroundColor: colors.backgroundMuted,
  },
});
