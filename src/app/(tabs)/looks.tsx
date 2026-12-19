import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { LookGridCard } from '@/components/looks/LookGridCard';
import { Button } from '@/components/ui/Button';
import { filterRemixLooks, type RemixFilter } from '@/data/mock-remix-looks';
import { FIRST_UPLOAD_TARGET, REMIX_MATCH_VERSION } from '@/lib/constants';
import { resolvedLookCoverUri } from '@/lib/look-cover';
import { computeWardrobeGaps } from '@/lib/wardrobe-gaps';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';


const FILTERS: RemixFilter[] = ['All', 'Casual', 'Work', 'Date', 'Weekend'];

export default function LooksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ fromRemix?: string }>();
  const fromRemix = params.fromRemix === '1';
  const hasHydrated = useWardrobeStore((s) => s.hasHydrated);
  const outfits = useWardrobeStore((s) => s.outfits);
  const remixLooks = useWardrobeStore((s) => s.remixLooks);
  const remixStatus = useWardrobeStore((s) => s.remixStatus);
  const lookReviewAccepted = useWardrobeStore((s) => s.lookReviewAccepted);
  const remixError = useWardrobeStore((s) => s.remixError);
  const ensureRemixLooks = useWardrobeStore((s) => s.ensureRemixLooks);
  const acceptFirstLookAndGenerateRest = useWardrobeStore((s) => s.acceptFirstLookAndGenerateRest);
  const startRemixGeneration = useWardrobeStore((s) => s.startRemixGeneration);
  const toggleSaveLook = useWardrobeStore((s) => s.toggleSaveLook);
  const isLookSaved = useWardrobeStore((s) => s.isLookSaved);
  const analysis = useOnboardingStore((s) => s.analysis);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const [filter, setFilter] = useState<RemixFilter>('All');
  const closetRevision = `${outfits.length}:${deletedItemIds.length}:${manualItems.length}`;

  const gapsCount = useMemo(() => {
    void closetRevision;
    const items = useWardrobeStore.getState().closetItems();
    const palette = analysis?.best_colors?.map((c) => ({ name: c.name, hex: c.hex })) ?? [];
    return computeWardrobeGaps(items, palette, 3).length;
  }, [analysis, closetRevision]);

  const uploadedCount = useWardrobeStore((s) => s.uploadedCount);
  const lookSourceCount = uploadedCount();
  const generatedLooks = useMemo(
    () =>
      remixLooks.filter(
        (look) => look.matchVersion === REMIX_MATCH_VERSION && Boolean(resolvedLookCoverUri(look)),
      ),
    [remixLooks],
  );

  useEffect(() => {
    void ensureRemixLooks();
  }, [ensureRemixLooks, hasHydrated, lookSourceCount, deletedItemIds.length]);

  const looks = useMemo(
    () => filterRemixLooks(filter, generatedLooks),
    [filter, generatedLooks],
  );
  const ready = remixStatus === 'ready' && generatedLooks.length > 0;
  const reviewing = remixStatus === 'review' && generatedLooks.length > 0;
  const loading =
    !hasHydrated ||
    (lookSourceCount >= FIRST_UPLOAD_TARGET &&
      generatedLooks.length === 0 &&
      remixStatus === 'generating');


  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.header}>
        {fromRemix ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/(tabs)/home')}
            style={styles.iconBtn}>
            <Ionicons name="close" size={22} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.iconBtn} />
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/look/saved')}
          style={styles.savedBtn}>
          <Text style={styles.savedLabel}>Saved</Text>
          <Ionicons name="heart-outline" size={16} color={colors.primary} />
        </Pressable>
      </View>

      <Text style={styles.title}>
        {fromRemix ? 'Your Outfits Are Ready!' : 'Your Looks'}
      </Text>
      <Text style={styles.subtitle}>
        {ready
          ? `${generatedLooks.length} new looks from the items you uploaded — each look in its own image.`
          : reviewing
            ? 'Review this first look. If the clothes match what you uploaded, generate the rest.'
            : 'Upload 15 clothing items. We create up to 25 new looks, each shown as one complete outfit.'}
      </Text>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.emptyTitle}>Creating your first look…</Text>
          <Text style={styles.subtitle}>
            Tagging your clothing items and generating one complete outfit image.
          </Text>
        </View>
      ) : remixError && generatedLooks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Could not create looks</Text>
          <Text style={styles.subtitle}>{remixError}</Text>
          <Button label="Try Again" onPress={() => void startRemixGeneration()} />
        </View>
      ) : !ready && !reviewing ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Upload clothing items to get looks</Text>
          <Text style={styles.subtitle}>
            Add {FIRST_UPLOAD_TARGET} individual items so we can create new outfits from those clothes.
          </Text>
          <Button label="Add Clothing Item" onPress={() => router.push('/upload/first')} />
        </View>
      ) : (
        <>
          {gapsCount > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Smart Buy suggestions"
              onPress={() => router.push('/wardrobe/insights')}
              style={styles.smartBuy}>
              <View style={styles.smartBuyCopy}>
                <Text style={styles.smartBuyEyebrow}>SMART BUY</Text>
                <Text style={styles.smartBuyTitle}>
                  {gapsCount} missing piece{gapsCount === 1 ? '' : 's'} can unlock more pairings
                </Text>
                <Text style={styles.smartBuyCaption}>
                  Buy something similar first — then we pair it with what you already own.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.primary} />
            </Pressable>
          ) : null}

          <View style={styles.filters}>
            {FILTERS.map((item) => {
              const active = filter === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setFilter(item)}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
                </Pressable>
              );
            })}
          </View>

          {reviewing ? (
            <Button
              label="Generate remaining looks"
              onPress={() => void acceptFirstLookAndGenerateRest()}
            />
          ) : null}
          {lookReviewAccepted && generatedLooks.length > 0 && generatedLooks.length < remixLooks.length ? (
            <Text style={styles.subtitle}>Generating the remaining looks, one outfit at a time…</Text>
          ) : null}

          <FlatList
            style={styles.list}
            data={looks}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={{
              paddingBottom: insets.bottom + spacing.xxl,
              paddingTop: spacing.xs,
            }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No looks in this filter</Text>
                <Text style={styles.subtitle}>Try All to see every matched look.</Text>
              </View>
            }
            renderItem={({ item }) => (
              <LookGridCard
                look={item}
                saved={isLookSaved(item.id)}
                onToggleSave={() => toggleSaveLook(item.id)}
                onPress={() => router.push(`/look/${item.id}`)}
              />
            )}
          />
        </>
      )}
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
    alignItems: 'center',
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
  },
  savedLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    fontFamily: typography.link.fontFamily,
  },
  title: {
    ...typography.h1,
    marginTop: spacing.md,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  smartBuy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderRadius: radii.photo,
    backgroundColor: colors.cream,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  smartBuyCopy: {
    flex: 1,
    gap: 2,
  },
  smartBuyEyebrow: {
    ...typography.eyebrow,
    color: colors.gold,
  },
  smartBuyTitle: {
    ...typography.link,
    fontSize: 14,
    lineHeight: 20,
  },
  smartBuyCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontFamily: typography.link.fontFamily,
  },
  chipTextActive: {
    color: colors.ctaText,
  },
  list: {
    flex: 1,
  },
  row: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  empty: {
    marginTop: spacing.xxxl,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    ...typography.title,
  },
});
