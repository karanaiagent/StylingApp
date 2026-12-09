import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ProgressRing } from '@/components/onboarding/ProgressRing';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { contentPositionForFocus } from '@/lib/outfit-analysis';
import { formatWeekRange, isEmptyWeeklyReport } from '@/lib/weekly-report';
import { useLookStore } from '@/stores/look';
import { useReportStore } from '@/stores/report';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function WeeklyReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isPro = useLookStore((s) => s.plan === 'pro');
  const generateLook = useLookStore((s) => s.generateLook);
  const ensureReports = useReportStore((s) => s.ensureReports);
  const getById = useReportStore((s) => s.getById);
  const latest = useReportStore((s) => s.latest);
  const [paywall, setPaywall] = useState(false);
  const [styling, setStyling] = useState(false);

  useEffect(() => {
    ensureReports();
  }, [ensureReports]);

  const report = useMemo(() => {
    if (typeof id === 'string' && id) {
      return getById(id) ?? latest();
    }
    return latest();
  }, [id, getById, latest]);

  if (!report || isEmptyWeeklyReport(report)) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenHeader fallbackHref="/(tabs)/profile" />
        <View style={styles.empty}>
          <Text style={styles.eyebrow}>WEEKLY STYLE RECAP</Text>
          <Text style={styles.title}>Your week in style</Text>
          {report ? (
            <Text style={styles.range}>{formatWeekRange(report.weekStart, report.weekEnd)}</Text>
          ) : null}
          <Text style={styles.body}>
            No style activity this week yet. Log what you wore, add wardrobe pieces, or create looks —
            your recap will fill in with real stats only.
          </Text>
          <Button label="Log today's outfit" onPress={() => router.push('/upload/daily')} />
          <Button
            label="Browse Looks"
            variant="secondary"
            onPress={() => router.push('/(tabs)/looks')}
          />
        </View>
      </View>
    );
  }

  const visibleInsights = isPro ? report.insights : report.insights.slice(0, 1);
  const lockedInsights = !isPro && report.insights.length > 1;

  const styleUnused = async () => {
    setStyling(true);
    try {
      const result = await generateLook('daily');
      if (result.ok) {
        router.push('/look/today');
      } else if (result.code === 'LIMIT') {
        setPaywall(true);
      }
    } finally {
      setStyling(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader fallbackHref="/(tabs)/profile" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>WEEKLY STYLE RECAP</Text>
        <Text style={styles.title}>Your week in style</Text>
        <Text style={styles.range}>{formatWeekRange(report.weekStart, report.weekEnd)}</Text>

        <View style={styles.statRow}>
          <StatCard value={String(report.looksCreated)} label="Looks created" />
          <StatCard value={String(report.itemsAdded)} label="Items added" />
          <StatCard value={String(report.daysLogged)} label="Days logged" />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Suggestion match</Text>
          {report.suggestedDays > 0 ? (
            <View style={styles.matchRow}>
              <ProgressRing size={112} progress={report.wearMatchPct / 100} />
              <Text style={styles.matchCopy}>
                You wore {report.matchedDays} of {report.suggestedDays} suggested look
                {report.suggestedDays === 1 ? '' : 's'}
              </Text>
            </View>
          ) : (
            <Text style={styles.body}>
              No suggested-look comparisons yet. Log an outfit and open the AI suggestion to start
              tracking matches.
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your colours this week</Text>
          {report.topColors.length ? (
            <>
              <View style={styles.colorBar}>
                {report.topColors.map((color) => (
                  <View
                    key={color.name}
                    style={{
                      flex: Math.max(color.pct, 4),
                      backgroundColor: color.hex,
                      height: '100%',
                    }}
                  />
                ))}
              </View>
              <View style={styles.colorLegend}>
                {report.topColors.map((color) => (
                  <View key={color.name} style={styles.legendItem}>
                    <View style={[styles.swatch, { backgroundColor: color.hex }]} />
                    <Text style={styles.legendText}>
                      {color.name} {color.pct}%
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={styles.body}>Not enough colour data yet. Log outfits to see your palette mix.</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Most worn</Text>
          <View style={styles.wornRow}>
            {report.mostWorn.length ? (
              report.mostWorn.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/wardrobe/item/${item.id}` as any)}
                  style={styles.wornTile}>
                  <Image
                    source={{ uri: item.imageUri }}
                    style={styles.wornImage}
                    contentFit="cover"
                    contentPosition={contentPositionForFocus('center')}
                  />
                  <Text style={styles.wornLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.wornMeta}>{item.timesWorn}× worn</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.body}>Log outfits to see your most-worn pieces.</Text>
            )}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Insights</Text>
          {visibleInsights.length ? (
            visibleInsights.map((insight, index) => (
              <View key={insight} style={styles.insightRow}>
                <Text style={styles.insightIndex}>{index + 1}.</Text>
                <Text style={styles.insightText}>{insight}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.body}>Insights appear once you log outfits or create looks.</Text>
          )}
          {lockedInsights ? (
            <View style={styles.lockWrap}>
              <View style={styles.lockedPreview}>
                {report.insights.slice(1).map((insight, index) => (
                  <View key={insight} style={styles.insightRow}>
                    <Text style={styles.insightIndex}>{index + 2}.</Text>
                    <Text style={styles.insightText}>{insight}</Text>
                  </View>
                ))}
              </View>
              <BlurView intensity={24} tint="light" style={StyleSheet.absoluteFill} />
              <View style={styles.lockOverlay}>
                <Text style={styles.lockTitle}>Unlock full insights</Text>
                <Button label="Upgrade to Pro" onPress={() => setPaywall(true)} />
              </View>
            </View>
          ) : null}
        </View>

        {isPro ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pieces you haven&apos;t worn</Text>
            {report.unusedItems.length ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.unusedRow}>
                  {report.unusedItems.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => router.push(`/wardrobe/item/${item.id}` as any)}
                      style={styles.unusedTile}>
                      <Image
                        source={{ uri: item.imageUri }}
                        style={styles.unusedImage}
                        contentFit="cover"
                      />
                      <Text style={styles.wornLabel} numberOfLines={1}>
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Button
                  label="Style this"
                  variant="secondary"
                  loading={styling}
                  onPress={() => {
                    void styleUnused();
                  }}
                />
              </>
            ) : (
              <Text style={styles.body}>Everything in your closet got some airtime. Nice.</Text>
            )}
          </View>
        ) : null}

        <Button
          label="Plan next week's looks"
          onPress={() => router.push('/(tabs)/looks')}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/report' as any)}
          style={styles.pastLink}>
          <Text style={styles.pastLinkText}>Past reports</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
        </Pressable>
      </ScrollView>

      <PaywallSheet
        visible={paywall}
        onClose={() => setPaywall(false)}
        reason="weekly_insights"
      />
    </View>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
    gap: spacing.lg,
  },
  empty: {
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  range: {
    ...typography.body,
    marginTop: -spacing.sm,
  },
  body: {
    ...typography.body,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 28,
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.caption,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  matchCopy: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  colorBar: {
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: colors.background,
  },
  colorLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  legendText: {
    ...typography.caption,
  },
  wornRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  wornTile: {
    flex: 1,
    gap: 4,
  },
  wornImage: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  wornLabel: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  wornMeta: {
    ...typography.caption,
  },
  insightRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  insightIndex: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.gold,
    width: 18,
  },
  insightText: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  lockWrap: {
    borderRadius: radii.card,
    overflow: 'hidden',
    minHeight: 120,
    marginTop: spacing.sm,
  },
  lockedPreview: {
    opacity: 0.45,
    gap: spacing.sm,
    padding: spacing.md,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  lockTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
  },
  unusedRow: {
    gap: spacing.sm,
  },
  unusedTile: {
    width: 96,
    gap: 4,
  },
  unusedImage: {
    width: 96,
    height: 120,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  pastLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
  },
  pastLinkText: {
    ...typography.link,
    textDecorationLine: 'underline',
  },
});
