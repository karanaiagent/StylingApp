import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { UndoToast } from '@/components/ui/UndoToast';
import { showAlert } from '@/lib/alert';
import { formatOfferPrice } from '@/lib/shop-offers';
import { safeBack } from '@/lib/nav';
import { useToastStore } from '@/stores/toast';
import { useWishlistStore, type WishlistItem } from '@/stores/wishlist';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

export default function WishlistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const items = useWishlistStore((s) => s.items);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const restoreItem = useWishlistStore((s) => s.restoreItem);
  const markPurchased = useWishlistStore((s) => s.markPurchased);
  const refreshPriceDrops = useWishlistStore((s) => s.refreshPriceDrops);
  const showToast = useToastStore((s) => s.show);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refreshPriceDrops();
  }, [refreshPriceDrops]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onRemove = (item: WishlistItem) => {
    removeItem(item.id);
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
    showToast('Removed from wishlist', {
      label: 'Undo',
      onPress: () => restoreItem(item),
    });
  };

  const onBought = async () => {
    if (!selected.size) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted && permission.accessPrivileges !== 'limited') {
      showAlert(
        'Photos permission needed',
        'Allow photo access so we can save what you bought into your wardrobe.',
      );
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    });
    if (picked.canceled || !picked.assets[0]?.uri) {
      showAlert(
        'Photo needed',
        'Add a photo of what you bought so it saves as a real wardrobe item — not a flat colour tile.',
      );
      return;
    }

    setBusy(true);
    try {
      const result = await markPurchased([...selected], picked.assets[0].uri);
      setSelected(new Set());
      router.push({
        pathname: '/wardrobe/new-item' as any,
        params: {
          ids: result.itemIds.join(','),
          unlocks: String(result.unlocksCount),
          name: result.name,
        },
      });
    } catch (error) {
      showAlert(
        'Couldn’t add to wardrobe',
        error instanceof Error ? error.message : 'Please try again with a photo.',
      );
    } finally {
      setBusy(false);
    }
  };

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
        <Text style={styles.title}>My Wishlist</Text>
        <Text style={styles.subtitle}>
          Saved retailer searches to compare later. Prices update on the store site — we don&apos;t
          invent price drops yet.
        </Text>

        {!items.length ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
            <Text style={styles.subtitle}>
              Shop a wardrobe gap and save retailer finds to compare later.
            </Text>
            <Button label="View Insights" onPress={() => router.push('/wardrobe/insights' as any)} />
          </View>
        ) : (
          items.map((item) => {
            const isSelected = selected.has(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggle(item.id)}
                style={[styles.card, isSelected && styles.cardSelected]}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => toggle(item.id)}
                  style={[styles.check, isSelected && styles.checkOn]}>
                  {isSelected ? (
                    <Ionicons name="checkmark" size={14} color={colors.ctaText} />
                  ) : null}
                </Pressable>

                <Pressable onPress={() => WebBrowser.openBrowserAsync(item.url)}>
                  <View style={[styles.image, { backgroundColor: item.colorHex }]}>
                    {item.imageUri ? (
                      <Image source={{ uri: item.imageUri }} style={styles.imageFill} contentFit="cover" />
                    ) : null}
                  </View>
                </Pressable>

                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.topRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Pressable hitSlop={8} onPress={() => onRemove(item)}>
                      <Ionicons name="heart" size={18} color={colors.error} />
                    </Pressable>
                  </View>
                  <Text style={styles.brand}>{item.brand}</Text>
                  <Text style={styles.meta}>
                    {formatOfferPrice({
                      price: item.latestPrice ?? item.price,
                      currency: item.currency,
                    })}{' '}
                    · {item.sizeHint} · {item.colorName}
                  </Text>
                  <Text style={styles.desc} numberOfLines={1}>
                    {item.description}
                  </Text>
                  <View style={styles.tags}>
                    {item.tags.slice(0, 3).map((tag) => (
                      <View key={tag} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Pressable>
            );
          })
        )}

        {items.length ? (
          <>
            <View style={styles.hintRow}>
              <Ionicons name="camera-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.hint}>
                Select an item, then tap I Bought This and upload a photo of it for your wardrobe.
              </Text>
            </View>
            <Button
              label="I Bought This"
              onPress={onBought}
              disabled={!selected.size}
              loading={busy}
            />
          </>
        ) : null}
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
  subtitle: { ...typography.body },
  empty: { gap: spacing.md, marginTop: spacing.xl },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.textPrimary,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  cardSelected: {
    backgroundColor: colors.cream,
    borderColor: colors.primary,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  checkOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  image: {
    width: 90,
    height: 110,
    borderRadius: 10,
    overflow: 'hidden',
  },
  imageFill: { width: '100%', height: '100%' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.textPrimary,
  },
  brand: {
    ...typography.eyebrow,
    fontSize: 11,
  },
  meta: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  desc: { ...typography.caption },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: {
    borderRadius: radii.pill,
    backgroundColor: colors.backgroundMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    fontFamily: fonts.caption,
    fontSize: 11,
    color: colors.textSecondary,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  hint: { ...typography.caption, flex: 1 },
});
