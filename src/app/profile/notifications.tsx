import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ProfileHeader } from '@/components/profile/ProfileHeader';
import {
  formatTimeAgo,
  useNotificationsStore,
  type NotificationFilter,
} from '@/stores/notifications';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const FILTERS: NotificationFilter[] = ['All', 'Looks', 'Shopping', 'Insight'];

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'n-daily-look': 'sparkles-outline',
  'n-gap': 'search-outline',
  'n-streak': 'ribbon-outline',
  'n-price': 'pricetag-outline',
  'n-occasion': 'calendar-outline',
  'n-recap': 'trending-up-outline',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<NotificationFilter>('All');
  const ensureSeed = useNotificationsStore((s) => s.ensureSeed);
  const items = useNotificationsStore((s) => s.items);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);

  useEffect(() => {
    ensureSeed();
  }, [ensureSeed]);

  const list = useMemo(() => {
    if (filter === 'All') return items;
    return items.filter((item) => item.category === filter);
  }, [items, filter]);

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader
        title="Notifications"
        rightLabel="Mark all"
        onRightPress={markAllRead}
      />
      <View style={styles.chips}>
        {FILTERS.map((chip) => {
          const active = chip === filter;
          return (
            <Pressable
              key={chip}
              onPress={() => setFilter(chip)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {!list.length ? (
          <Text style={styles.empty}>You&apos;re all caught up.</Text>
        ) : (
          list.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                markRead(item.id);
                if (item.route) router.push(item.route as any);
              }}
              style={[styles.row, !item.read && styles.rowUnread]}>
              <View style={styles.icon}>
                <Ionicons
                  name={ICONS[item.id] ?? 'notifications-outline'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.time}>{formatTimeAgo(item.createdAt)}</Text>
                </View>
                <Text style={styles.body} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    marginBottom: spacing.md,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  chipTextActive: { color: colors.ctaText },
  list: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxxl,
    gap: spacing.sm,
  },
  empty: {
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.xxxl,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.card,
  },
  rowUnread: {
    backgroundColor: colors.cream,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  itemTitle: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 17,
    color: colors.textPrimary,
  },
  time: {
    ...typography.eyebrow,
    fontSize: 11,
  },
  body: { ...typography.caption },
});
