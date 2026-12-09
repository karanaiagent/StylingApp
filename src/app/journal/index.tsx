import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { localDateKey } from '@/data/mock-looks';
import { safeBack } from '@/lib/nav';
import { useJournalStore, type OutfitLog } from '@/stores/journal';
import { colors, radii, spacing, typography } from '@/theme/tokens';


const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function startWeekday(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).getDay();
}

function monthLabel(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function padKey(year: number, monthIndex: number, day: number) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function PhotoJournalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = localDateKey();
  const streakDays = useJournalStore((s) => s.streakDays);
  const logs = useJournalStore((s) => s.logs);
  const logPhotoUri = useJournalStore((s) => s.logPhotoUri);

  const initial = useMemo(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  }, []);
  const [cursor, setCursor] = useState(initial);

  const monthLogs = useMemo(
    () =>
      logs.filter((log) => {
        const [y, m] = log.date.split('-').map(Number);
        return y === cursor.year && m === cursor.month + 1;
      }),
    [logs, cursor.year, cursor.month],
  );
  const byDate = useMemo(() => {
    const map: Record<string, OutfitLog> = {};
    monthLogs.forEach((log) => {
      map[log.date] = log;
    });
    return map;
  }, [monthLogs]);

  const totalDays = daysInMonth(cursor.year, cursor.month);
  const offset = startWeekday(cursor.year, cursor.month);
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Photo Journal</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.monthRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => shiftMonth(-1)}
            style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.month}>{monthLabel(cursor.year, cursor.month)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => shiftMonth(1)}
            style={styles.iconBtn}>
            <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        {streakDays > 0 ? (
          <Text style={styles.streak}>Style streak · {streakDays} days</Text>
        ) : (
          <Text style={styles.streak}>Log an outfit to start your streak</Text>
        )}

        <View style={styles.weekRow}>
          {WEEKDAYS.map((day) => (
            <Text key={day} style={styles.weekday}>
              {day}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map((day, index) => {
            if (!day) {
              return <View key={`empty-${index}`} style={styles.cell} />;
            }
            const key = padKey(cursor.year, cursor.month, day);
            const log = byDate[key];
            const isToday = key === today;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                disabled={!log}
                onPress={() => {
                  if (log) router.push(`/journal/${log.id}`);
                }}
                style={[styles.cell, isToday && styles.todayCell]}>
                {log ? (
                  <Image
                    source={{ uri: logPhotoUri(log) }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.emptyDay, isToday && styles.todayEmpty]}>
                    <Text style={[styles.dayNum, isToday && styles.todayNum]}>{day}</Text>
                  </View>
                )}
                {log ? <Text style={styles.overlayDay}>{day}</Text> : null}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/upload/daily')}
          style={styles.addRow}>
          <Ionicons name="camera-outline" size={18} color={colors.primary} />
          <Text style={styles.addText}>Add today&apos;s outfit</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screen - 8,
    minHeight: 44,
  },
  headerTitle: {
    ...typography.title,
    flex: 1,
    textAlign: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  month: {
    ...typography.h2,
    fontSize: 24,
  },
  streak: {
    ...typography.caption,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekday: {
    ...typography.caption,
    width: `${100 / 7}%`,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 3,
  },
  todayCell: {
    borderRadius: 10,
  },
  emptyDay: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: colors.backgroundMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayEmpty: {
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  dayNum: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  todayNum: {
    fontFamily: typography.link.fontFamily,
    color: colors.gold,
  },
  thumb: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: colors.cream,
  },
  overlayDay: {
    position: 'absolute',
    left: 8,
    top: 8,
    ...typography.caption,
    color: colors.ctaText,
    fontFamily: typography.link.fontFamily,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  addRow: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.cream,
  },
  addText: {
    ...typography.link,
  },
});
