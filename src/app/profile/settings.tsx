import { Linking, Platform, Share, StyleSheet, Text, View, ScrollView } from 'react-native';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileListRow } from '@/components/profile/ProfileListRow';
import { confirmAction, showAlert } from '@/lib/alert';
import { getAppVersion } from '@/lib/version';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, spacing, typography } from '@/theme/tokens';

const PRIVACY_URL = 'https://stylemuse.app/privacy';
const TERMS_URL = 'https://stylemuse.app/terms';
const HELP_URL = 'mailto:hello@stylemuse.app?subject=StyleMuse%20Help';
const SHARE_URL = 'https://stylemuse.app';
const SHARE_MESSAGE =
  'Discover StyleMuse — outfits from the wardrobe you already own.';

async function copyShareLink() {
  const text = `${SHARE_MESSAGE}\n${SHARE_URL}`;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showAlert('Link copied', 'Paste it anywhere to share StyleMuse with friends.');
      return;
    }
  } catch {
    // fall through
  }
  showAlert('Share StyleMuse', `${SHARE_MESSAGE}\n\n${SHARE_URL}`);
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resetWardrobeBuild = useWardrobeStore((s) => s.resetWardrobeBuild);
  const outfitCount = useWardrobeStore((s) => s.outfits.length);
  const version = getAppVersion();

  const clearUploadedOutfits = () => {
    void confirmAction({
      title: 'Clear uploaded outfits?',
      message:
        outfitCount > 0
          ? `Remove all ${outfitCount} uploaded clothing items and looks? You can upload again anytime.`
          : 'This removes your uploaded clothing items and looks. You can upload again anytime.',
      confirmLabel: 'Clear',
      destructive: true,
    }).then((ok) => {
      if (!ok) return;
      resetWardrobeBuild();
      void import('@/lib/api/user-data').then((mod) => mod.clearRemoteWardrobeUploads());
      showAlert('Wardrobe cleared', 'Your uploaded clothing items were removed.');
      router.replace('/(tabs)/home');
    });
  };

  const rateApp = async () => {
    try {
      if (await StoreReview.isAvailableAsync()) {
        await StoreReview.requestReview();
        return;
      }
    } catch {
      // fall through
    }
    showAlert('Thanks!', 'Store review isn’t available on this build yet.');
  };

  const shareApp = async () => {
    try {
      const result = await Share.share(
        Platform.OS === 'ios'
          ? { message: SHARE_MESSAGE, url: SHARE_URL }
          : { message: `${SHARE_MESSAGE}\n${SHARE_URL}`, title: 'StyleMuse' },
      );
      // User dismissed the sheet — nothing else to do.
      if (result.action === Share.dismissedAction) return;
    } catch {
      // Browser/desktop without Web Share API — copy or show the link instead.
      await copyShareLink();
    }
  };

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Settings" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>Manage app preferences.</Text>

        <Text style={styles.section}>ACCOUNT SETTINGS</Text>
        <ProfileListRow
          icon="card-outline"
          label="Account & Subscription"
          caption="Manage plan, details, and membership"
          onPress={() => router.push('/profile/subscription' as any)}
        />
        <ProfileListRow
          icon="person-outline"
          label="Edit Profile"
          caption="Update name, email, and body type bio"
          onPress={() => router.push('/profile/edit' as any)}
        />

        <Text style={styles.section}>PREFERENCES</Text>
        <ProfileListRow
          icon="color-palette-outline"
          label="Style Preferences"
          caption="Your preferred colors, vibes, and brands"
          onPress={() => router.push('/profile/style' as any)}
        />
        <ProfileListRow
          icon="notifications-outline"
          label="Notification Preferences"
          caption="Daily look reminders and shopping tips"
          onPress={() => router.push('/profile/notification-prefs' as any)}
        />

        <Text style={styles.section}>SUPPORT & LEGAL</Text>
        <ProfileListRow
          icon="help-circle-outline"
          label="Help & Support"
          caption="FAQs, guides, and customer support channels"
          onPress={() => Linking.openURL(HELP_URL)}
        />
        <ProfileListRow
          icon="shield-outline"
          label="Privacy Policy"
          caption="How we handle your generated outfit data"
          onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}
        />
        <ProfileListRow
          icon="document-text-outline"
          label="Terms of Service"
          caption="StyleMuse application rules and policies"
          onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)}
        />

        <Text style={styles.section}>OTHER</Text>
        <ProfileListRow
          icon="trash-outline"
          label="Clear uploaded outfits"
          caption={
            outfitCount
              ? `Remove ${outfitCount} outfit photo${outfitCount === 1 ? '' : 's'} from this device`
              : 'No uploaded outfits on this device'
          }
          onPress={clearUploadedOutfits}
        />
        <ProfileListRow
          icon="star-outline"
          label="Rate StyleMuse"
          caption="Love the app? Let us know on the Store"
          onPress={rateApp}
        />
        <ProfileListRow
          icon="share-social-outline"
          label="Share with Friends"
          caption="Invite friends to get premium insights"
          onPress={shareApp}
        />
        <ProfileListRow
          icon="information-circle-outline"
          label="App Version"
          rightText={`v${version}`}
          showChevron={false}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxxl,
    gap: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    marginBottom: spacing.md,
  },
  section: {
    ...typography.eyebrow,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
});
