import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { UndoToast } from '@/components/ui/UndoToast';
import { contentPositionForFocus } from '@/lib/outfit-analysis';
import { safeBack } from '@/lib/nav';
import {
  chipMatchesItem,
  emptyCopyForChip,
  type WardrobeGroup,
  type WardrobeItem,
} from '@/lib/wardrobe-items';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

type ItemGridScreenProps = {
  title: string;
  group: WardrobeGroup;
  chips: readonly string[];
  addCategoryHint?: string;
};

function HangerEmpty() {
  return (
    <View style={styles.emptyArt}>
      <Svg width={88} height={72} viewBox="0 0 88 72" fill="none">
        <Circle cx="44" cy="18" r="8" stroke={colors.gold} strokeWidth="2" />
        <Path
          d="M44 26v8M20 58c8-14 16-20 24-20s16 6 24 20"
          stroke={colors.primary}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <Circle cx="18" cy="20" r="2" fill={colors.gold} />
        <Circle cx="70" cy="24" r="1.5" fill={colors.gold} />
        <Circle cx="66" cy="14" r="1.2" fill={colors.gold} />
      </Svg>
    </View>
  );
}

export function ItemGridScreen({ title, group, chips, addCategoryHint }: ItemGridScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [chip, setChip] = useState<string>(chips[0] ?? 'All');
  const outfits = useWardrobeStore((s) => s.outfits);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const hasHydrated = useWardrobeStore((s) => s.hasHydrated);
  const closetRevision = [
    hasHydrated,
    outfits.length,
    deletedItemIds.join('|'),
    manualItems.map((m) => `${m.id}:${m.label}:${m.category}:${m.color}`).join('|'),
    outfits
      .flatMap((o) => (o.pieces ?? []).map((p) => `${p.id}:${p.label}:${p.category}:${p.color}`))
      .join('|'),
    outfits[0]?.uri ?? '',
  ].join('::');
  const items = useMemo(() => {
    void closetRevision;
    return useWardrobeStore.getState().closetItemsByGroup(group);
  }, [group, closetRevision]);

  const filtered = useMemo(
    () => items.filter((item) => chipMatchesItem(chip, item)),
    [chip, items],
  );

  const gap = spacing.sm;
  const pad = spacing.lg;
  const tile = Math.floor((width - spacing.screen * 2 - pad * 2 - gap * 2) / 3);

  const openAdd = () => {
    router.push({
      pathname: '/wardrobe/add' as any,
      params: { category: addCategoryHint || group },
    });
  };

  const renderItem = ({ item }: { item: WardrobeItem }) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/wardrobe/item/${item.id}` as any)}
      style={[styles.tile, { width: tile, height: tile }]}>
      {item.imageUri ? (
        <Image
          source={{ uri: item.imageUri }}
          style={styles.tileImage}
          contentFit="cover"
          contentPosition={contentPositionForFocus(item.focus)}
          transition={0}
        />
      ) : (
        <View style={styles.tileFallback}>
          <Ionicons name="shirt-outline" size={22} color={colors.placeholder} />
        </View>
      )}
      {item.metal ? <Text style={styles.metalTag}>{item.metal}</Text> : null}
    </Pressable>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => safeBack('/(tabs)/wardrobe')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => safeBack('/(tabs)/wardrobe')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.chips}>
        <FlatList
          horizontal
          data={[...chips]}
          keyExtractor={(c) => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item: c }) => {
            const active = c === chip;
            return (
              <Pressable
                onPress={() => setChip(c)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      <View style={styles.panel}>
        {filtered.length ? (
          <>
            <Text style={styles.count}>
              {filtered.length} item{filtered.length === 1 ? '' : 's'} detected
            </Text>
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              numColumns={3}
              columnWrapperStyle={{ gap }}
              contentContainerStyle={{ gap, paddingBottom: insets.bottom + spacing.xxxl }}
              showsVerticalScrollIndicator={false}
              renderItem={renderItem}
            />
          </>
        ) : (
          <View style={styles.empty}>
            <HangerEmpty />
            <Text style={styles.emptyTitle}>{emptyCopyForChip(chip)}</Text>
            <Text style={styles.emptyBody}>
              Add items to build your wardrobe and get better style suggestions.
            </Text>
            <Button label="+ Add Item" onPress={openAdd} style={styles.addBtn} />
          </View>
        )}
      </View>
      <UndoToast />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
  },
  iconBtn: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  chips: {
    marginTop: spacing.sm,
  },
  chipRow: {
    paddingHorizontal: spacing.screen,
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.ctaText,
  },
  panel: {
    flex: 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.screen,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  count: {
    ...typography.caption,
    marginBottom: spacing.md,
  },
  tile: {
    borderRadius: 10,
    backgroundColor: '#F4F4F4',
    overflow: 'hidden',
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundMuted,
  },
  metalTag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.caption,
    fontSize: 10,
    color: colors.textPrimary,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  emptyArt: {
    width: 120,
    height: 100,
    borderRadius: 60,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    textAlign: 'center',
  },
  addBtn: {
    minWidth: 180,
    marginTop: spacing.sm,
  },
});
