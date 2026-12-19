import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { ProfileListRow } from '@/components/profile/ProfileListRow';
import { useAuthStore } from '@/stores/auth';
import { useJournalStore } from '@/stores/journal';
import { useLookStore } from '@/stores/look';
import { useReportStore } from '@/stores/report';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function ProfileTabScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.fullName);
  const avatarUri = useAuthStore((s) => s.avatarDisplayUri());
  const logout = useAuthStore((s) => s.logout);
  const isPro = useLookStore((s) => s.plan === 'pro');
  const remixLooks = useWardrobeStore((s) => s.remixLooks);
  const outfits = useWardrobeStore((s) => s.outfits);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const streakDays = useJournalStore((s) => s.streakDays);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const closetRevision = `${outfits.length}:${manualItems.length}:${deletedItemIds.length}`;
  const closetCount = useMemo(() => {
    void closetRevision;
    return useWardrobeStore.getState().closetItems().length;
  }, [closetRevision]);

  const stats = useMemo(
    () => [
      { value: String(closetCount || 0), label: 'Items' },
      { value: String(remixLooks.length || 0), label: 'Looks Created' },
      { value: `${streakDays || 0} Days`, label: 'Style Streak' },
    ],
    [closetCount, remixLooks.length, streakDays],
  );

  const initial = (fullName || 'S').trim().charAt(0).toUpperCase();

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.avatarRing}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
          )}
        </View>
        <Text style={styles.name}>{fullName || 'Your Profile'}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/profile/edit' as any)}
          style={styles.editPill}>
          <Text style={styles.editPillText}>Edit Profile</Text>
        </Pressable>

        <View style={styles.statsRow}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {!isPro ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/profile/subscription' as any)}
            style={styles.upgradeBanner}>
            <Ionicons name="sparkles" size={16} color={colors.gold} />
            <Text style={styles.upgradeText}>Upgrade to Pro — unlimited looks & Smart Buy</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </Pressable>
        ) : null}

        <View style={styles.menu}>
          <ProfileListRow
            icon="color-palette-outline"
            label="Style Preferences"
            onPress={() => router.push('/profile/style' as any)}
          />
          <ProfileListRow
            icon="sparkles-outline"
            label="Style DNA"
            onPress={() => router.push('/(onboarding)/style-dna' as any)}
          />
          <ProfileListRow
            icon="heart-outline"
            label="Saved Looks"
            onPress={() => router.push('/look/saved')}
          />
          <ProfileListRow
            icon="calendar-outline"
            label="Style Report"
            onPress={() => {
              const latest = useReportStore.getState().latest();
              if (latest) {
                router.push(`/report/${latest.id}` as any);
                return;
              }
              router.push('/report' as any);
            }}
          />
          <ProfileListRow
            icon="bag-handle-outline"
            label="My Wishlist"
            onPress={() => {
              if (!isPro) {
                setPaywall(true);
                return;
              }
              router.push('/wardrobe/wishlist' as any);
            }}
          />
          <ProfileListRow
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push('/profile/notifications' as any)}
          />
          <ProfileListRow
            icon="settings-outline"
            label="Settings"
            onPress={() => router.push('/profile/settings')}
          />
          <ProfileListRow
            icon="information-circle-outline"
            label="About StyleMuse"
            onPress={() => router.push('/profile/about' as any)}
          />
          <ProfileListRow
            icon="log-out-outline"
            label="Log Out"
            destructive
            showChevron={false}
            onPress={() => setLogoutOpen(true)}
          />
        </View>
      </ScrollView>

      <Modal visible={logoutOpen} transparent animationType="fade" onRequestClose={() => setLogoutOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLogoutOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>Log out of StyleMuse?</Text>
            <Text style={styles.sheetBody}>You can sign back in anytime with your account.</Text>
            <Button
              label="Log Out"
              onPress={() => {
                setLogoutOpen(false);
                void logout().finally(() => {
                  router.replace('/(auth)/splash');
                });
              }}
            />
            <Button label="Cancel" variant="secondary" onPress={() => setLogoutOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
      <PaywallSheet visible={paywall} onClose={() => setPaywall(false)} reason="smart_buy" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  avatarFallback: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fonts.heading,
    fontSize: 36,
    color: colors.primary,
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 32,
    color: colors.textPrimary,
  },
  editPill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  editPillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cream,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  upgradeBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  upgradeText: {
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  menu: {
    width: '100%',
    marginTop: spacing.sm,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.dimOverlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.photo,
    borderTopRightRadius: radii.photo,
    padding: spacing.xxl,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  sheetTitle: {
    ...typography.title,
    textAlign: 'center',
  },
  sheetBody: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
