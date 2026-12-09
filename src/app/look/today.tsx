import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlatLay } from '@/components/look/FlatLay';
import { LookSkeleton } from '@/components/look/LookSkeleton';
import { LookSlotCards } from '@/components/look/LookSlotCards';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { TodayOutfitHero } from '@/components/look/TodayOutfitHero';
import { WeatherTipRow } from '@/components/look/WeatherTipRow';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { formatLookDate, isValidLook, itemsForLook } from '@/data/mock-looks';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { isPinnedRemixLook } from '@/lib/daily-look-from-closet';
import { canonicalSaveIdForDailyLook } from '@/lib/saved-looks';
import { resolveTodayHeroUri } from '@/lib/today-look-uri';
import { safeBack } from '@/lib/nav';
import { useLookStore } from '@/stores/look';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function TodayLookScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const todayLook = useLookStore((s) => s.todayLook);
  const hasHydrated = useLookStore((s) => s.hasHydrated);
  const isGenerating = useLookStore((s) => s.isGenerating);
  const error = useLookStore((s) => s.error);
  const ensureTodayLook = useLookStore((s) => s.ensureTodayLook);
  const toggleSave = useLookStore((s) => s.toggleSave);
  const savedLookIds = useWardrobeStore((s) => s.savedLookIds);
  const markWorn = useLookStore((s) => s.markWorn);
  const clearError = useLookStore((s) => s.clearError);
  const generateLook = useLookStore((s) => s.generateLook);
  const outfits = useWardrobeStore((s) => s.outfits);
  const wardrobeHydrated = useWardrobeStore((s) => s.hasHydrated);
  const uploaded = outfits.length;

  const [failed, setFailed] = useState(false);
  const showPaywall = error === 'LIMIT';
  const look = isValidLook(todayLook) ? todayLook : null;
  const saveId = look ? canonicalSaveIdForDailyLook(look) : null;
  // Subscribe to savedLookIds so hearts stay in sync with Looks / Journal.
  const saved = Boolean(saveId && savedLookIds.includes(saveId));
  const wardrobeTooSmall = error === 'WARDROBE_TOO_SMALL' || uploaded < 1;
  const pinnedRemix = isPinnedRemixLook(look);

  // Identical resolver to Home dashboard.
  const heroUri = useMemo(
    () => (pinnedRemix ? undefined : resolveTodayHeroUri(look, outfits)),
    [pinnedRemix, look, outfits],
  );
  const remixItems = pinnedRemix && look ? itemsForLook(look) : [];
  const hasVisual = pinnedRemix ? remixItems.length > 0 : Boolean(heroUri);

  const showSkeleton =
    ((!hasHydrated || !wardrobeHydrated) && !hasVisual) ||
    (!look && !failed && !wardrobeTooSmall) ||
    (isGenerating && !hasVisual && !pinnedRemix);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      await ensureTodayLook();
    } catch {
      setFailed(true);
    }
  }, [ensureTodayLook]);

  useEffect(() => {
    const hydrateFallback = setTimeout(() => {
      if (!useLookStore.getState().hasHydrated) {
        useLookStore.setState({ hasHydrated: true });
      }
    }, 300);
    return () => clearTimeout(hydrateFallback);
  }, []);

  useEffect(() => {
    if (!hasHydrated || !wardrobeHydrated) return;
    if (wardrobeTooSmall) return;
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [hasHydrated, wardrobeHydrated, load, wardrobeTooSmall, uploaded]);

  const handleWear = () => {
    if (!look) return;
    markWorn(look.id);
    router.push({
      pathname: '/look/finalized',
      params: { lookId: look.id },
    });
  };

  const handleTryAnother = async () => {
    const result = await generateLook('alternate');
    if (!result.ok) return;
    // Keep user on today with the new outfit (same screen, same hero source).
    if (result.look) {
      useLookStore.setState({ todayLook: result.look, alternateLook: null });
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader fallbackHref="/(tabs)/home" onBack={() => safeBack('/(tabs)/home')} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Today&apos;s Look</Text>
          <Text style={styles.subtitle}>Styled for You • {formatLookDate()}</Text>
          {look?.occasion ? (
            <View style={styles.occasionChip}>
              <Text style={styles.occasionChipText}>{look.occasion}</Text>
            </View>
          ) : null}
        </View>

        {showSkeleton ? (
          <LookSkeleton />
        ) : look && hasVisual ? (
          <>
            <Text style={styles.fromCloset}>
              {pinnedRemix ? 'Same look you selected' : 'From your wardrobe'}
            </Text>
            {pinnedRemix ? (
              <FlatLay
                items={remixItems}
                title={look.title}
                saved={saved}
                onToggleSave={() => toggleSave(look)}
                showBrandMark={false}
                aspectRatio={0.78}
                imageContentFit="cover"
              />
            ) : (
              <TodayOutfitHero
                imageUri={heroUri!}
                title={look.title}
                saved={saved}
                onToggleSave={() => toggleSave(look)}
                aspectRatio={0.78}
              />
            )}
            <LookSlotCards look={look} />
            <WeatherTipRow
              tempF={look.weather.tempF}
              condition={look.weather.condition}
              tip={look.stylingTip}
            />

            <View style={styles.actions}>
              <View style={styles.actionRow}>
                <Button
                  label="Wear this Look"
                  style={styles.actionBtn}
                  disabled={isGenerating}
                  onPress={handleWear}
                />
                <Button
                  label="Try Another Look"
                  variant="secondary"
                  style={styles.actionBtn}
                  loading={isGenerating}
                  disabled={isGenerating}
                  onPress={handleTryAnother}
                />
              </View>
              <Pressable
                accessibilityRole="link"
                disabled={isGenerating}
                onPress={() => router.push('/look/occasion')}
                style={styles.changeOccasion}>
                <Text style={[typography.link, styles.underline]}>Change Occasion</Text>
              </Pressable>
            </View>
          </>
        ) : wardrobeTooSmall ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Upload an outfit first</Text>
            <Text style={styles.subtitle}>
              Today&apos;s Look shows one real outfit photo from your wardrobe — not stock images.
              {uploaded < FIRST_UPLOAD_TARGET
                ? ` Add outfit photos to get started (${uploaded}/${FIRST_UPLOAD_TARGET}).`
                : ''}
            </Text>
            <Button label="Add Outfit Photos" onPress={() => router.push('/upload/first')} />
          </View>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Couldn&apos;t load your outfit</Text>
            <Text style={styles.subtitle}>Try again in a moment.</Text>
            <Button label="Retry" onPress={load} />
          </View>
        )}
      </ScrollView>

      <PaywallSheet visible={showPaywall} onClose={clearError} />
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
    gap: spacing.xl,
  },
  headerCopy: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.body,
  },
  fromCloset: {
    ...typography.eyebrow,
    marginBottom: -spacing.md,
  },
  occasionChip: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  occasionChipText: {
    ...typography.caption,
    color: colors.primary,
    fontFamily: typography.link.fontFamily,
  },
  actions: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionBtn: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  changeOccasion: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  empty: {
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
  },
  emptyTitle: {
    ...typography.title,
  },
});
