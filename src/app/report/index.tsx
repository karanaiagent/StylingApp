import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { formatWeekRange, isEmptyWeeklyReport } from '@/lib/weekly-report';
import { useReportStore } from '@/stores/report';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function PastReportsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ensureReports = useReportStore((s) => s.ensureReports);
  const reports = useReportStore((s) => s.reports);

  useEffect(() => {
    ensureReports();
  }, [ensureReports]);

  const rows = useMemo(
    () => [...reports].sort((a, b) => b.weekStart.localeCompare(a.weekStart)),
    [reports],
  );

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Past reports" fallbackHref="/(tabs)/profile" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {rows.length === 0 ? (
          <Text style={styles.emptyText}>
            No reports yet. Log outfits through the week to build your first recap.
          </Text>
        ) : (
          rows.map((report) => {
            const empty = isEmptyWeeklyReport(report);
            return (
              <Pressable
                key={report.id}
                accessibilityRole="button"
                onPress={() => router.push(`/report/${report.id}` as any)}
                style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>
                    {formatWeekRange(report.weekStart, report.weekEnd)}
                  </Text>
                  <Text style={styles.rowBody}>
                    {empty
                      ? 'No activity this week'
                      : `${report.looksCreated} looks · ${report.daysLogged} days logged · ${report.wearMatchPct}% match`}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </Pressable>
            );
          })
        )}
      </ScrollView>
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
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  rowTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  rowBody: {
    ...typography.caption,
    marginTop: 4,
  },
  emptyText: {
    ...typography.body,
    marginTop: spacing.lg,
  },
});
