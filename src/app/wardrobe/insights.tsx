import { useMemo, useState } from 'react';
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { safeBack } from '@/lib/nav';
import { computeWardrobeGaps } from '@/lib/wardrobe-gaps';
import { useLookStore } from '@/stores/look';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

const PAGE_WIDTH = Dimensions.get('window').width - spacing.screen * 2;

export default function WardrobeInsightsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isPro = useLookStore((s) => s.plan === 'pro');
  const [paywall, setPaywall] = useState(false);
  const [page, setPage] = useState(0);

  const outfits = useWardrobeStore((s) => s.outfits);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const analysis = useOnboardingStore((s) => s.analysis);
  const closetRevision = `${outfits.length}:${deletedItemIds.length}:${manualItems.length}`;

  const gaps = useMemo(() => {
    void closetRevision;
    const items = useWardrobeStore.getState().closetItems();
    const palette = analysis?.best_colors?.map((c) => ({ name: c.name, hex: c.hex })) ?? [];
    return computeWardrobeGaps(items, palette, 3);
  }, [closetRevision, analysis]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    setPage(Math.round(x / PAGE_WIDTH));
  };

  if (!isPro) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Header onBack={() => safeBack('/(tabs)/wardrobe')} />
        <View style={styles.lockedBox}>
          <Text style={styles.title}>Wardrobe Insight</Text>
          <Text style={styles.subtitle}>Upgrade to see the pieces that unlock more looks.</Text>
          <Button label="Upgrade to Pro" onPress={() => setPaywall(true)} />
        </View>
        <PaywallSheet visible={paywall} onClose={() => setPaywall(false)} reason="smart_buy" />
      </View>
    );
  }

  const active = gaps[page] ?? gaps[0];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Header onBack={() => safeBack('/(tabs)/wardrobe')} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Wardrobe Insight</Text>
        <Text style={styles.subtitle}>
          {gaps.length} key item{gaps.length === 1 ? '' : 's'} can unlock even more looks for you.
        </Text>

        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          style={{ marginHorizontal: -0 }}>
          {gaps.map((gap) => {
            const example = useWardrobeStore
              .getState()
              .closetItems()
              .find((item) => gap.exampleItemIds.includes(item.id));
            return (
              <View key={gap.id} style={[styles.heroCard, { width: PAGE_WIDTH }]}>
                <View style={styles.missingPill}>
                  <Text style={styles.missingPillText}>Missing Piece</Text>
                </View>
                <View style={[styles.heroVisual, { backgroundColor: gap.colorHex }]}>
                  {example?.imageUri ? (
                    <Image
                      source={{ uri: example.imageUri }}
                      style={styles.heroImage}
                      contentFit="cover"
                    />
                  ) : (
                    <Ionicons name="shirt-outline" size={64} color={colors.primary} />
                  )}
                </View>
                <View style={styles.captionCard}>
                  <Text style={styles.gapName}>{gap.name}</Text>
                  <View style={styles.colorRow}>
                    <View style={[styles.dot, { backgroundColor: gap.colorHex }]} />
                    <Text style={styles.colorLabel}>
                      {gap.colorName} {gap.colorHex}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {gaps.length > 1 ? (
          <View style={styles.dots}>
            {gaps.map((gap, index) => (
              <View key={gap.id} style={[styles.dotPage, index === page && styles.dotPageActive]} />
            ))}
          </View>
        ) : null}

        <Text style={styles.section}>Why It Matters</Text>
        {(active?.reasons ?? []).map((reason, index) => (
          <View key={reason.title} style={styles.reasonRow}>
            <View style={styles.reasonIcon}>
              <Ionicons
                name={
                  index === 0 ? 'sparkles-outline' : index === 1 ? 'shirt-outline' : 'sunny-outline'
                }
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.reasonTitle}>{reason.title}</Text>
              <Text style={styles.reasonBody}>{reason.body}</Text>
            </View>
          </View>
        ))}

        <Button
          label="Find on Amazon, Myntra & more"
          style={{ marginTop: spacing.xl }}
          onPress={() => {
            if (!active) return;
            router.push(`/wardrobe/shop/${active.id}` as any);
          }}
        />
      </ScrollView>
    </View>
  );
}

function Header({ onBack }: { onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.iconBtn}>
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </Pressable>
      <View style={styles.iconBtn} />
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
  heroCard: {
    backgroundColor: colors.cream,
    borderRadius: 20,
    padding: spacing.lg,
    marginRight: 0,
    gap: spacing.md,
  },
  missingPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  missingPillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.textSecondary,
  },
  heroVisual: {
    height: 220,
    borderRadius: radii.card,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    opacity: 0.85,
  },
  captionCard: {
    backgroundColor: colors.background,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  gapName: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.border,
  },
  colorLabel: {
    ...typography.caption,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  dotPage: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.divider,
  },
  dotPageActive: {
    backgroundColor: colors.primary,
    width: 16,
  },
  section: {
    ...typography.fieldTitle,
    marginTop: spacing.lg,
  },
  reasonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  reasonIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  reasonBody: {
    ...typography.caption,
    marginTop: 2,
  },
  lockedBox: {
    padding: spacing.screen,
    gap: spacing.lg,
  },
});
