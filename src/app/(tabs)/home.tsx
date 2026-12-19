import { useCallback, useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ThirtyDayProgress } from '@/components/home/ThirtyDayProgress';
import { WardrobeBuildCard } from '@/components/home/WardrobeBuildCard';
import { WeatherCard } from '@/components/home/WeatherCard';
import { TodayOutfitHero } from '@/components/look/TodayOutfitHero';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { resolveTodayHeroUri } from '@/lib/today-look-uri';
import { fetchWeatherForCoords } from '@/lib/weather';
import { useAuthStore } from '@/stores/auth';
import { useJournalStore } from '@/stores/journal';
import { useLookStore } from '@/stores/look';
import { useNotificationsStore } from '@/stores/notifications';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour >= 17) return 'Good Evening';
  if (hour >= 12) return 'Good Afternoon';
  return 'Good Morning';
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.fullName);
  const location = useOnboardingStore((s) => s.location);
  const setLocation = useOnboardingStore((s) => s.setLocation);
  const city = location?.city ?? 'Add location';
  const outfits = useWardrobeStore((s) => s.outfits);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const closetRevision = `${outfits.length}:${manualItems.length}`;
  const lookOutfits = useMemo(() => {
    void closetRevision;
    return useWardrobeStore.getState().lookOutfits();
  }, [closetRevision]);
  const remixStatus = useWardrobeStore((s) => s.remixStatus);
  const hasHydrated = useWardrobeStore((s) => s.hasHydrated);
  const ensureRemixLooks = useWardrobeStore((s) => s.ensureRemixLooks);
  const todayLook = useLookStore((s) => s.todayLook);
  const ensureTodayLook = useLookStore((s) => s.ensureTodayLook);
  const lookHydrated = useLookStore((s) => s.hasHydrated);
  const isGenerating = useLookStore((s) => s.isGenerating);
  const journalDays = useJournalStore(
    (s) => new Set(s.logs.map((log) => log.date)).size,
  );
  const unreadNotifs = useNotificationsStore((s) => s.items.filter((n) => !n.read).length);
  const ensureNotifSeed = useNotificationsStore((s) => s.ensureSeed);
  const uploadedCount = useWardrobeStore((s) => s.uploadedCount);
  const uploaded = uploadedCount();
  const hasOutfits = uploaded >= 1;
  const wardrobeReady = uploaded >= FIRST_UPLOAD_TARGET;
  const firstName = useMemo(() => fullName.split(' ')[0] || 'there', [fullName]);

  useEffect(() => {
    const current = useOnboardingStore.getState().location;
    if (current?.lat == null || current?.lng == null) return;
    let cancelled = false;
    void fetchWeatherForCoords(current.lat, current.lng).then((weather) => {
      if (cancelled || !weather) return;
      const latest = useOnboardingStore.getState().location;
      if (!latest || latest.lat !== current.lat || latest.lng !== current.lng) return;
      setLocation({
        ...latest,
        ...weather,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [location?.lat, location?.lng, setLocation]);

  useEffect(() => {
    ensureNotifSeed();
  }, [ensureNotifSeed]);

  // Same resolver as View Full Look — never diverge for single-outfit mode.
  const heroUri = useMemo(
    () => resolveTodayHeroUri(todayLook, lookOutfits),
    [todayLook, lookOutfits],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      if (!useWardrobeStore.getState().hasHydrated) {
        useWardrobeStore.setState({ hasHydrated: true });
      }
    }, 350);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    void ensureRemixLooks();
  }, [ensureRemixLooks, hasHydrated, uploaded]);

  const outfitUriKey = useMemo(
    () => outfits.map((o) => `${o.id}:${o.uri}`).join('|'),
    [outfits],
  );

  useEffect(() => {
    if (!hasHydrated || !lookHydrated || !hasOutfits) return;
    void ensureTodayLook().catch(() => {
      // Empty state handled by UI.
    });
  }, [ensureTodayLook, hasHydrated, lookHydrated, hasOutfits, uploaded, outfitUriKey]);

  const openToday = useCallback(() => {
    void ensureTodayLook().finally(() => {
      router.push('/look/today');
    });
  }, [ensureTodayLook, router]);

  if (!hasHydrated) {
    return <View style={styles.screen} />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/profile/settings')}
          style={styles.avatar}>
          <Text style={styles.avatarText}>{firstName.slice(0, 1).toUpperCase()}</Text>
        </Pressable>
        <View style={styles.greetingWrap}>
          <Text style={styles.greeting}>
            {greetingForNow()}, {firstName}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            unreadNotifs > 0 ? `Notifications, ${unreadNotifs} unread` : 'Notifications'
          }
          onPress={() => router.push('/profile/notifications' as any)}
          style={styles.bell}>
          <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
          {unreadNotifs > 0 ? (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {unreadNotifs > 9 ? '9+' : String(unreadNotifs)}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <WeatherCard
        tempC={location?.tempNow ?? null}
        city={city}
        advice={
          location?.styleHint ||
          (location
            ? 'Checking today’s weather for outfit advice.'
            : 'Add your city to personalize outfits for local weather.')
        }
      />

      {hasOutfits ? (
        <View style={styles.todayCard}>
          {heroUri ? (
            <TodayOutfitHero
              imageUri={heroUri}
              title={todayLook?.title || "Today's Outfit"}
              onPress={openToday}
              aspectRatio={0.92}
            />
          ) : (
            <Pressable onPress={openToday} style={styles.heroPlaceholder}>
              {isGenerating ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={styles.placeholderText}>Loading your outfit…</Text>
              )}
            </Pressable>
          )}
          <Text style={styles.todayEyebrow}>TODAY&apos;S LOOK</Text>
          <Text style={styles.todayBody}>One complete outfit from your wardrobe</Text>
          <Pressable accessibilityRole="link" onPress={openToday}>
            <Text style={styles.todayCta}>View full look →</Text>
          </Pressable>
        </View>
      ) : (
        <WardrobeBuildCard
          uploaded={uploaded}
          onAddPhoto={() => router.push('/upload/first')}
        />
      )}

      {wardrobeReady && remixStatus === 'generating' ? (
        <View style={styles.pendingCard}>
          <Text style={styles.pendingTitle}>Creating your looks…</Text>
          <Text style={styles.pendingBody}>
            You can keep browsing. We&apos;ll notify you when your looks are ready.
          </Text>
          <Pressable onPress={() => router.push('/upload/complete')}>
            <Text style={styles.pendingLink}>Check progress</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/journal')}>
        <ThirtyDayProgress daysCompleted={Math.min(journalDays, 30)} />
      </Pressable>
    </ScrollView>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.primary,
  },
  greetingWrap: {
    flex: 1,
  },
  greeting: {
    ...typography.title,
    fontSize: 22,
    lineHeight: 28,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    color: colors.ctaText,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    lineHeight: 11,
  },
  todayCard: {
    gap: spacing.sm,
  },
  heroPlaceholder: {
    width: '100%',
    aspectRatio: 0.92,
    borderRadius: radii.photo,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  placeholderText: {
    ...typography.caption,
  },
  todayEyebrow: {
    ...typography.eyebrow,
    marginTop: spacing.xs,
  },
  todayBody: {
    ...typography.caption,
  },
  todayCta: {
    ...typography.link,
    textDecorationLine: 'underline',
  },
  pendingCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pendingTitle: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  pendingBody: {
    ...typography.caption,
  },
  pendingLink: {
    ...typography.link,
    textDecorationLine: 'underline',
  },
});
