import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { PaywallSheet } from '@/components/look/PaywallSheet';
import { UndoToast } from '@/components/ui/UndoToast';
import { contentPositionForFocus } from '@/lib/outfit-analysis';
import { computeWardrobeGaps } from '@/lib/wardrobe-gaps';
import type { WardrobeItem } from '@/lib/wardrobe-items';
import { useLookStore } from '@/stores/look';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

function CategoryCard({
  title,
  caption,
  preview,
  onPress,
}: {
  title: string;
  caption: string;
  preview: WardrobeItem[];
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.categoryCard}>
      <View style={styles.categoryHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.categoryTitle}>{title}</Text>
          <Text style={styles.categoryCaption}>{caption}</Text>
        </View>
        <View style={styles.chevron}>
          <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
        </View>
      </View>
      <View style={styles.thumbRow}>
        {Array.from({ length: 4 }).map((_, index) => {
          const item = preview[index];
          return (
            <View key={item?.id ?? `empty-${index}`} style={styles.thumb}>
              {item?.imageUri ? (
                <Image
                  source={{ uri: item.imageUri }}
                  style={styles.thumbImage}
                  contentFit="cover"
                  contentPosition={contentPositionForFocus(item.focus)}
                  transition={0}
                />
              ) : item ? (
                <View style={styles.thumbFallback}>
                  <Ionicons name="shirt-outline" size={18} color={colors.placeholder} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

export default function WardrobeTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isPro = useLookStore((s) => s.plan === 'pro');
  const [paywall, setPaywall] = useState(false);
  const analysis = useOnboardingStore((s) => s.analysis);
  const outfits = useWardrobeStore((s) => s.outfits);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const hasHydrated = useWardrobeStore((s) => s.hasHydrated);
  // Include first outfit uri so UI refreshes after native image hydration.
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
  const summary = useMemo(() => {
    void closetRevision;
    return useWardrobeStore.getState().wardrobeSummary();
  }, [closetRevision]);
  const gapsCount = useMemo(() => {
    void closetRevision;
    const items = useWardrobeStore.getState().closetItems();
    const palette = analysis?.best_colors?.map((c) => ({ name: c.name, hex: c.hex })) ?? [];
    return computeWardrobeGaps(items, palette, 3).length;
  }, [closetRevision, analysis]);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + 96,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Wardrobe</Text>
        <Text style={styles.subtitle}>Everything you own, organized in one place.</Text>

        <CategoryCard
          title="Apparel"
          caption={`${summary.apparelCount} item${summary.apparelCount === 1 ? '' : 's'} detected`}
          preview={summary.apparelPreview}
          onPress={() => router.push('/wardrobe/apparel' as any)}
        />
        <CategoryCard
          title="Bags & Shoes"
          caption={`${summary.bagsShoesCount} saved item${summary.bagsShoesCount === 1 ? '' : 's'}`}
          preview={summary.bagsShoesPreview}
          onPress={() => router.push('/wardrobe/bags-shoes' as any)}
        />
        <CategoryCard
          title="Jewellery & Accessories"
          caption={`${summary.jewelleryCount} saved item${summary.jewelleryCount === 1 ? '' : 's'}`}
          preview={summary.jewelleryPreview}
          onPress={() => router.push('/wardrobe/jewellery' as any)}
        />

        <View style={styles.insightsCard}>
          <Text style={styles.insightsEyebrow}>SMARTER STYLE AWAITS</Text>
          <View style={styles.insightsBody}>
            <View style={{ flex: 1, gap: spacing.sm }}>
              <View style={styles.insightsTitleRow}>
                <Ionicons name="sparkles" size={16} color={colors.gold} />
                <Text style={styles.insightsTitle}>Wardrobe Insights</Text>
                {!isPro ? (
                  <Ionicons name="lock-closed" size={14} color={colors.primary} />
                ) : null}
              </View>
              <Text style={styles.insightsCaption}>
                AI-powered analysis of what you own.
              </Text>
              <View style={styles.gapRow}>
                <Ionicons name="shirt-outline" size={18} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.gapTitle}>
                    {gapsCount} wardrobe gap{gapsCount === 1 ? '' : 's'} identified
                  </Text>
                  <Text style={styles.gapCaption}>
                    Add the right pieces to unlock more outfit combinations.
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.collage}>
              <Text style={styles.collageScript}>Build a more{'\n'}versatile you</Text>
            </View>
          </View>
          {!isPro ? (
            <BlurView intensity={22} tint="light" style={styles.insightsBlur} pointerEvents="none" />
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (!isPro) {
                setPaywall(true);
                return;
              }
              router.push('/wardrobe/insights' as any);
            }}
            style={[styles.insightsCta, styles.insightsCtaRaised]}>
            <Text style={styles.insightsCtaText}>
              {isPro ? 'View Insights →' : 'Unlock with Pro'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/wardrobe/wishlist' as any)}
          style={styles.wishlistLink}>
          <Ionicons name="heart-outline" size={18} color={colors.primary} />
          <Text style={styles.wishlistLinkText}>My Wishlist</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
        </Pressable>

        <View style={styles.mottoWrap}>
          <View style={styles.mottoLine} />
          <Text style={styles.motto}>
            A more stylish you, starts with what you already have.
          </Text>
          <View style={styles.mottoLine} />
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add item"
        onPress={() => router.push('/wardrobe/add' as any)}
        style={[styles.fab, { bottom: insets.bottom + 72 }]}>
        <Ionicons name="add" size={28} color={colors.ctaText} />
      </Pressable>
      <UndoToast />
      <PaywallSheet visible={paywall} onClose={() => setPaywall(false)} reason="smart_buy" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.screen,
    gap: spacing.lg,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    marginTop: -spacing.sm,
  },
  categoryCard: {
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  categoryTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  categoryCaption: {
    ...typography.caption,
    marginTop: 2,
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumb: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: '#F4F4F4',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundMuted,
  },
  insightsCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
  },
  insightsBlur: {
    ...StyleSheet.absoluteFill,
  },
  wishlistLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  wishlistLinkText: {
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  insightsEyebrow: {
    ...typography.eyebrow,
  },
  insightsBody: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  insightsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  insightsTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textPrimary,
  },
  insightsCaption: {
    ...typography.body,
  },
  gapRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  gapTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  gapCaption: {
    ...typography.caption,
    marginTop: 2,
  },
  insightsCta: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    backgroundColor: colors.textPrimary,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  insightsCtaRaised: {
    position: 'relative',
    zIndex: 2,
    marginTop: spacing.md,
  },
  insightsCtaText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.ctaText,
  },
  collage: {
    width: 96,
    borderRadius: radii.card,
    backgroundColor: colors.backgroundMuted,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  collageScript: {
    fontFamily: fonts.headingItalic,
    fontSize: 14,
    lineHeight: 18,
    color: colors.primary,
    textAlign: 'center',
  },
  mottoWrap: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  mottoLine: {
    width: 48,
    height: 1,
    backgroundColor: colors.divider,
  },
  motto: {
    fontFamily: fonts.headingItalic,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  fab: {
    position: 'absolute',
    right: spacing.screen,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});
