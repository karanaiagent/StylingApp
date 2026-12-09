import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { UndoToast } from '@/components/ui/UndoToast';
import { safeBack } from '@/lib/nav';
import { computeWardrobeGaps } from '@/lib/wardrobe-gaps';
import {
  buildGapSearchQuery,
  buildShopOffers,
  detectMarket,
  formatOfferPrice,
  marketLabel,
} from '@/lib/shop-offers';
import { useLookStore } from '@/stores/look';
import { useOnboardingStore } from '@/stores/onboarding';
import { useToastStore } from '@/stores/toast';
import { useWardrobeStore } from '@/stores/wardrobe';
import { useWishlistStore } from '@/stores/wishlist';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

export default function ShopThisItemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gapId } = useLocalSearchParams<{ gapId: string }>();
  const isPro = useLookStore((s) => s.plan === 'pro');
  const city = useOnboardingStore((s) => s.location?.city);
  const analysis = useOnboardingStore((s) => s.analysis);
  const addOffers = useWishlistStore((s) => s.addOffers);
  const showToast = useToastStore((s) => s.show);
  const [hearted, setHearted] = useState<Set<string>>(new Set());

  const gap = useMemo(() => {
    const items = useWardrobeStore.getState().closetItems();
    const palette = analysis?.best_colors?.map((c) => ({ name: c.name, hex: c.hex })) ?? [];
    const gaps = computeWardrobeGaps(items, palette, 3);
    return gaps.find((g) => g.id === gapId) ?? gaps[0] ?? null;
  }, [gapId, analysis]);

  const exampleImage = useMemo(() => {
    if (!gap) return undefined;
    return useWardrobeStore
      .getState()
      .closetItems()
      .find((item) => gap.exampleItemIds.includes(item.id))?.imageUri;
  }, [gap]);

  const market = useMemo(() => detectMarket(city), [city]);

  const searchQuery = useMemo(
    () => (gap ? buildGapSearchQuery(gap) : ''),
    [gap],
  );

  const offers = useMemo(() => {
    if (!gap) return [];
    return buildShopOffers(gap, { city, market, imageUri: exampleImage, limit: 8 });
  }, [gap, city, market, exampleImage]);

  if (!isPro) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.title}>Shop This Item</Text>
        <Text style={styles.subtitle}>
          Pro unlocks Amazon, Myntra, Ajio and more for missing pieces.
        </Text>
        <Button label="Back" onPress={() => safeBack('/wardrobe/insights')} />
      </View>
    );
  }

  if (!gap) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.title}>No offers right now</Text>
        <Text style={styles.subtitle}>We&apos;ll alert you when we find one.</Text>
        <Button label="Back" onPress={() => safeBack('/wardrobe/insights')} />
      </View>
    );
  }

  const toggleHeart = (id: string) => {
    setHearted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openOffer = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url, {
        enableBarCollapsing: true,
        showTitle: true,
      });
    } catch {
      const can = await Linking.canOpenURL(url);
      if (can) await Linking.openURL(url);
    }
  };

  const saveWishlist = () => {
    const selected = offers.filter((offer) => hearted.has(offer.id));
    const toSave = selected.length ? selected : offers.slice(0, 1);
    addOffers(gap, toSave);
    showToast('Saved to wishlist', {
      label: 'View',
      onPress: () => router.push('/wardrobe/wishlist' as any),
    });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/wardrobe/insights')}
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
        <Text style={styles.title}>Shop This Item</Text>
        <Text style={styles.subtitle}>
          These open retailer search results for a similar {gap.name.toLowerCase()} — not an exact
          product link. Compare prices and sizes on their site ({marketLabel(market)}).
        </Text>

        <View style={styles.gapPill}>
          <View style={[styles.swatch, { backgroundColor: gap.colorHex }]} />
          <Text style={styles.gapPillText}>Looking for: {gap.colorName} {gap.name}</Text>
        </View>
        {searchQuery ? (
          <Text style={styles.queryHint}>Search: “{searchQuery}”</Text>
        ) : null}

        {offers.length === 0 ? (
          <Text style={styles.subtitle}>No offers right now. We&apos;ll alert you when we find one.</Text>
        ) : (
          offers.map((offer) => (
            <View key={offer.id} style={styles.card}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${offer.ctaLabel} for ${offer.title}`}
                onPress={() => openOffer(offer.url)}
                style={styles.cardMain}>
                <View style={[styles.thumb, { backgroundColor: gap.colorHex }]}>
                  {offer.imageUri ? (
                    <Image
                      source={{ uri: offer.imageUri }}
                      style={styles.thumbImage}
                      contentFit="cover"
                    />
                  ) : (
                    <Ionicons name="bag-outline" size={22} color={colors.primary} />
                  )}
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.retailer}>{offer.retailer}</Text>
                  <Text style={styles.product} numberOfLines={2}>
                    {offer.title}
                  </Text>
                  <Text style={styles.price}>{formatOfferPrice(offer)}</Text>
                  <View style={styles.ctaRow}>
                    <Ionicons name="open-outline" size={14} color={colors.gold} />
                    <Text style={styles.cta}>{offer.ctaLabel ?? `Open on ${offer.retailer}`}</Text>
                  </View>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  hearted.has(offer.id) ? 'Remove from shortlist' : 'Shortlist this retailer'
                }
                hitSlop={8}
                onPress={() => toggleHeart(offer.id)}
                style={styles.heart}>
                <Ionicons
                  name={hearted.has(offer.id) ? 'heart' : 'heart-outline'}
                  size={18}
                  color={hearted.has(offer.id) ? colors.error : colors.textSecondary}
                />
              </Pressable>
            </View>
          ))
        )}

        <Text style={styles.footerNote}>
          Checkout happens on the retailer&apos;s site. StyleMuse doesn&apos;t track live prices yet
          — use Search to compare offers, then save favourites to your wishlist.
        </Text>
        <Button label="Save To Wishlist" onPress={saveWishlist} disabled={!offers.length} />
      </ScrollView>
      <UndoToast />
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
    gap: spacing.md,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    marginBottom: spacing.sm,
  },
  gapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  gapPillText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontFamily: fonts.bodySemiBold,
  },
  queryHint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: -spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  cardMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: '100%', height: '100%' },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  retailer: {
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.textPrimary,
  },
  product: {
    ...typography.caption,
  },
  price: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
    marginTop: 2,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  cta: {
    ...typography.caption,
    color: colors.gold,
    fontFamily: fonts.bodySemiBold,
  },
  heart: {
    padding: 4,
    alignSelf: 'flex-start',
  },
  footerNote: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
