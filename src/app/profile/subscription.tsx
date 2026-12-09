import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { getProPlanPrices } from '@/lib/pricing';
import { detectMarket } from '@/lib/shop-offers';
import { useAuthStore } from '@/stores/auth';
import { useLookStore } from '@/stores/look';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { useWishlistStore } from '@/stores/wishlist';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const BASIC_PERKS = [
  '3 daily outfit suggestions',
  'Basic wardrobe management',
  'Limited style insights',
];

const PRO_PERKS = [
  'Unlimited daily outfit suggestions',
  'Advanced wardrobe analytics & combos',
  'Smart Buy shopping recommendations',
  'Priority personal style support',
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.fullName);
  const email = useAuthStore((s) => s.email);
  const avatarUri = useAuthStore((s) => s.avatarDisplayUri());
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const isPro = useLookStore((s) => s.plan === 'pro');
  const setPlan = useLookStore((s) => s.setPlan);
  const resetWardrobe = useWardrobeStore((s) => s.resetWardrobeBuild);
  const clearWishlist = useWishlistStore((s) => s.items);
  const city = useOnboardingStore((s) => s.location?.city);
  const prices = getProPlanPrices(detectMarket(city));

  const [billing, setBilling] = useState<'monthly' | 'yearly' | null>(isPro ? 'yearly' : null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const initial = (fullName || 'S').trim().charAt(0).toUpperCase();

  const upgrade = () => {
    if (!billing) return;
    // Do not grant free Pro — payment gateway / RevenueCat not wired yet.
    setWelcomeOpen(true);
  };

  const restore = () => {
    // No store receipts yet — keep UX honest.
    setWelcomeOpen(false);
  };

  const onDelete = () => {
    if (confirmText.trim().toUpperCase() !== 'DELETE') return;
    deleteAccount();
    resetWardrobe();
    // Clear wishlist items
    clearWishlist.forEach((item) => useWishlistStore.getState().removeItem(item.id));
    setDeleteOpen(false);
    router.replace('/(auth)/splash');
  };

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Account & Subscription" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.userRow}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{fullName || 'StyleMuse Member'}</Text>
            <Text style={styles.userEmail}>{email}</Text>
          </View>
        </View>

        <Text style={styles.section}>CURRENT PLAN</Text>
        <View style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle}>{isPro ? 'StyleMuse Pro' : 'StyleMuse Basic'}</Text>
            <View style={styles.planPill}>
              <Text style={styles.planPillText}>{isPro ? 'PRO' : 'FREE PLAN'}</Text>
            </View>
          </View>
          {(isPro ? PRO_PERKS.slice(0, 3) : BASIC_PERKS).map((perk) => (
            <View key={perk} style={styles.perkRow}>
              <Ionicons name="checkmark" size={16} color={colors.primary} />
              <Text style={styles.perkText}>{perk}</Text>
            </View>
          ))}
          {isPro ? (
            <Button
              label="Manage subscription"
              variant="secondary"
              style={{ marginTop: spacing.md }}
              onPress={() =>
                WebBrowser.openBrowserAsync(
                  'https://apps.apple.com/account/subscriptions',
                )
              }
            />
          ) : null}
        </View>

        {!isPro ? (
          <>
            <Text style={styles.section}>PREMIUM UNLOCK BENEFITS</Text>
            <View style={styles.benefitsCard}>
              {PRO_PERKS.map((perk) => (
                <View key={perk} style={styles.perkRow}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.error} />
                  <Text style={styles.perkText}>{perk}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.section}>CHOOSE YOUR PLAN</Text>
            <View style={styles.billingRow}>
              <Pressable
                onPress={() => setBilling('monthly')}
                style={[styles.billingCard, billing === 'monthly' && styles.billingSelected]}>
                <Text style={styles.billingEyebrow}>MONTHLY</Text>
                <Text style={styles.billingPrice}>{prices.monthlyLabel}</Text>
                <Text style={styles.billingCaption}>/ Month · Billed Monthly</Text>
                <View style={[styles.radio, billing === 'monthly' && styles.radioOn]} />
              </Pressable>
              <Pressable
                onPress={() => setBilling('yearly')}
                style={[styles.billingCard, billing === 'yearly' && styles.billingSelected]}>
                <View style={styles.bestValue}>
                  <Text style={styles.bestValueText}>BEST VALUE</Text>
                </View>
                <Text style={styles.billingEyebrow}>YEARLY</Text>
                <Text style={styles.billingPrice}>{prices.yearlyLabel}</Text>
                <Text style={styles.billingCaption}>/ Year · Billed Yearly</Text>
                <View style={[styles.radio, billing === 'yearly' && styles.radioOn]} />
              </Pressable>
            </View>

            <Button
              label="Upgrade to Pro"
              onPress={upgrade}
              disabled={!billing}
              style={{ marginTop: spacing.md }}
            />
            <Pressable onPress={restore}>
              <Text style={styles.restore}>Restore Purchases</Text>
            </Pressable>
            <Text style={styles.priceNote}>{prices.disclaimer}</Text>
            <Text style={styles.legal}>
              Subscriptions auto-renew unless cancelled at least 24 hours before the end of the
              current period. Manage in your store account settings. By continuing you agree to our
              Terms and Privacy Policy. Shop prices may differ by retailer and are shown in your
              market currency when available.
            </Text>
          </>
        ) : null}

        {typeof __DEV__ !== 'undefined' && __DEV__ ? (
          <View style={styles.devBox}>
            <Text style={styles.devTitle}>Dev only — test Pro without payment</Text>
            <Text style={styles.devBody}>
              Payments are not wired yet. Use this to unlock Smart Buy / Insights while testing.
            </Text>
            <Button
              label={isPro ? 'Switch to Basic' : 'Enable Pro for testing'}
              variant="secondary"
              onPress={() => setPlan(isPro ? 'basic' : 'pro')}
            />
          </View>
        ) : null}

        <Pressable onPress={() => setDeleteOpen(true)} style={{ marginTop: spacing.xl }}>
          <Text style={styles.delete}>Delete Account</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={welcomeOpen} transparent animationType="fade" onRequestClose={() => setWelcomeOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setWelcomeOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>Payments coming soon</Text>
            <Text style={styles.sheetBody}>
              Checkout is not connected yet. When the payment gateway is added, Upgrade will charge
              through the store and unlock Pro for real — it will not grant free access.
            </Text>
            <Button label="Got it" onPress={() => setWelcomeOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={deleteOpen} transparent animationType="fade" onRequestClose={() => setDeleteOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setDeleteOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>Delete Account</Text>
            <Text style={styles.sheetBody}>
              This permanently removes your wardrobe, looks, and account data. Type DELETE to
              confirm.
            </Text>
            <TextInput
              value={confirmText}
              onChangeText={setConfirmText}
              autoCapitalize="characters"
              placeholder="DELETE"
              placeholderTextColor={colors.placeholder}
              style={styles.confirmInput}
            />
            <Button
              label="Delete Account"
              onPress={onDelete}
              disabled={confirmText.trim().toUpperCase() !== 'DELETE'}
            />
            <Button label="Cancel" variant="secondary" onPress={() => setDeleteOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.primary,
  },
  userName: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
  },
  userEmail: { ...typography.caption },
  section: { ...typography.eyebrow, marginTop: spacing.md },
  planCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  planTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
    flex: 1,
  },
  planPill: {
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  planPillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    color: colors.primary,
  },
  benefitsCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  perkText: { ...typography.bodyPrimary, flex: 1 },
  billingRow: { flexDirection: 'row', gap: spacing.md },
  billingCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing.md,
    gap: 4,
    minHeight: 120,
  },
  billingSelected: {
    borderColor: colors.gold,
    backgroundColor: '#FBF7F1',
  },
  bestValue: {
    alignSelf: 'flex-start',
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  bestValueText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 9,
    color: colors.ctaText,
  },
  billingEyebrow: { ...typography.eyebrow, fontSize: 10 },
  billingPrice: {
    fontFamily: fonts.heading,
    fontSize: 24,
    color: colors.textPrimary,
  },
  billingCaption: { ...typography.caption },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginTop: 'auto',
    alignSelf: 'flex-end',
  },
  radioOn: {
    borderColor: colors.gold,
    backgroundColor: colors.gold,
  },
  restore: {
    ...typography.link,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: spacing.sm,
  },
  priceNote: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  legal: {
    ...typography.caption,
    textAlign: 'center',
  },
  delete: {
    fontFamily: fonts.bodySemiBold,
    color: colors.error,
    textAlign: 'center',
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
  sheetTitle: { ...typography.title, textAlign: 'center' },
  sheetBody: { ...typography.body, textAlign: 'center' },
  confirmInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: fonts.bodySemiBold,
    color: colors.textPrimary,
  },
  devBox: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.cream,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  devTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.gold,
  },
  devBody: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
});
