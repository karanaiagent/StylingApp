import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { openSettings } from '@/lib/permissions';
import { useNotificationsStore, type NotificationPrefs } from '@/stores/notifications';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

type ToggleKey = Exclude<keyof NotificationPrefs, 'dailyLookTime'>;

const TOGGLES: {
  section: string;
  rows: { key: ToggleKey; title: string; caption: string }[];
}[] = [
  {
    section: 'DAILY STYLING',
    rows: [
      {
        key: 'dailyLookEnabled',
        title: 'Daily Look Suggestions',
        caption: 'Get curated outfits every morning',
      },
      {
        key: 'weatherBased',
        title: 'Weather-Based Recommendations',
        caption: 'Adapts suggestions to real-time climate',
      },
    ],
  },
  {
    section: 'WARDROBE UPDATES',
    rows: [
      {
        key: 'newItemAdded',
        title: 'New Item Added Confirmation',
        caption: 'Confirm when a piece is saved to your closet',
      },
      {
        key: 'wardrobeInsights',
        title: 'Wardrobe Insights & Gap Reports',
        caption: 'Missing-piece ideas that unlock more looks',
      },
      {
        key: 'styleStreak',
        title: 'Style Streak Reminders',
        caption: 'Keep your daily styling habit going',
      },
      {
        key: 'priceDrop',
        title: 'Price Drop Alerts',
        caption: 'Coming soon — for now, compare prices on the retailer site',
      },
      {
        key: 'wishlistUpdates',
        title: 'Wishlist Updates',
        caption: 'Reminders about items you’ve saved to compare',
      },
      {
        key: 'smartBuy',
        title: 'Smart Buy Recommendations',
        caption: 'Shopping ideas matched to your wardrobe',
      },
    ],
  },
  {
    section: 'APP UPDATES',
    rows: [
      {
        key: 'newFeatures',
        title: 'New Features & Tips',
        caption: 'Product updates and styling tips',
      },
      {
        key: 'weeklyRecap',
        title: 'Weekly Style Recap',
        caption: 'A summary of looks and worn pieces',
      },
    ],
  },
];

function formatTimeLabel(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const hour = h ?? 7;
  const minute = m ?? 0;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = ((hour + 11) % 12) + 1;
  return `${display}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export default function NotificationPrefsScreen() {
  const insets = useSafeAreaInsets();
  const prefs = useNotificationsStore((s) => s.prefs);
  const updatePref = useNotificationsStore((s) => s.updatePref);
  const [showOsHint, setShowOsHint] = useState(true);

  const cycleTime = () => {
    const options = ['07:00', '08:00', '09:00', '06:30'];
    const idx = options.indexOf(prefs.dailyLookTime);
    updatePref('dailyLookTime', options[(idx + 1) % options.length]!);
  };

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Notifications Preferences" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          Control what you want to receive. Daily Look and Weekly Recap schedule local reminders on
          this device when notifications are allowed.
        </Text>

        {showOsHint ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Make sure notifications are allowed in system Settings.
            </Text>
            <Pressable
              onPress={() => {
                void openSettings();
                setShowOsHint(false);
              }}>
              <Text style={styles.bannerLink}>Turn on</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={styles.section}>DAILY STYLING</Text>
        <Pressable style={styles.timeRow} onPress={cycleTime}>
          <View style={styles.timeIcon}>
            <Ionicons name="time-outline" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>
              {formatTimeLabel(prefs.dailyLookTime)} Daily Look
            </Text>
            <Text style={styles.rowCaption}>
              Get your outfit suggestion every morning at {formatTimeLabel(prefs.dailyLookTime)}
            </Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timePillText}>{formatTimeLabel(prefs.dailyLookTime)}</Text>
          </View>
        </Pressable>

        {TOGGLES.map((group) => (
          <View key={group.section} style={{ gap: spacing.sm }}>
            <Text style={styles.section}>{group.section}</Text>
            {group.rows.map((row) => (
              <View key={row.key} style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowCaption}>{row.caption}</Text>
                </View>
                <Switch
                  value={Boolean(prefs[row.key])}
                  onValueChange={(value) => updatePref(row.key, value)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={Platform.OS === 'android' ? colors.background : undefined}
                />
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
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
  subtitle: { ...typography.body, marginBottom: spacing.sm },
  banner: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  bannerText: { ...typography.bodyPrimary, flex: 1 },
  bannerLink: {
    fontFamily: fonts.bodySemiBold,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  section: {
    ...typography.eyebrow,
    marginTop: spacing.md,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  timeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timePillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  rowCaption: { ...typography.caption, marginTop: 2 },
});
