import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { FlatLay } from '@/components/look/FlatLay';
import { Button } from '@/components/ui/Button';
import { SharpImage } from '@/components/ui/SharpImage';
import { resolveCompareLookItems } from '@/lib/journal-detect';
import { safeBack } from '@/lib/nav';
import { snapshotFromJournalSuggestion } from '@/lib/saved-looks';
import { useJournalStore } from '@/stores/journal';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function AiSuggestedLookScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ logId?: string }>();
  const logId = typeof params.logId === 'string' ? params.logId : '';
  const log = useJournalStore((s) => s.getLogById(logId));
  const ensureCompare = useJournalStore((s) => s.ensureCompare);
  const cached = useJournalStore((s) => s.compareByLogId[logId]);
  const saveId = logId ? `journal-${logId}` : '';
  const savedLookIds = useWardrobeStore((s) => s.savedLookIds);
  const toggleSaveLook = useWardrobeStore((s) => s.toggleSaveLook);
  const saved = Boolean(saveId && savedLookIds.includes(saveId));

  useEffect(() => {
    if (logId) ensureCompare(logId);
  }, [ensureCompare, logId]);

  const suggestion = cached ?? (logId ? ensureCompare(logId) : null);
  const items = useMemo(() => {
    if (!suggestion) return [];
    return resolveCompareLookItems(suggestion, useWardrobeStore.getState().closetItems());
  }, [suggestion]);
  const moreLikeThis = useMemo(() => {
    if (!suggestion) return [];
    return resolveCompareLookItems(
      {
        itemIds: suggestion.moreLikeThisIds ?? [],
        imagesById: suggestion.imagesById,
        labelsById: suggestion.labelsById,
      },
      useWardrobeStore.getState().closetItems(),
    );
  }, [suggestion]);

  if (!log || !suggestion) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Suggestion unavailable</Text>
        <Button label="Back" onPress={() => safeBack('/journal')} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack(`/journal/${log.id}`)}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Suggested Look</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <FlatLay
          items={items}
          title={suggestion.title}
          saved={saved}
          onToggleSave={() => {
            if (!logId || !suggestion) return;
            toggleSaveLook(saveId, snapshotFromJournalSuggestion(logId, suggestion, items));
          }}
          aspectRatio={1.05}
          imageContentFit="cover"
        />

        <Text style={styles.title}>{suggestion.title}</Text>
        <Text style={styles.body}>{suggestion.subtitle}</Text>

        <Text style={styles.section}>Outfit Pieces</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.piecesRow}>
          {items.map((item) => (
            <View key={item.id} style={styles.piece}>
              <SharpImage source={item.image as any} style={styles.pieceThumb} contentFit="contain" />
              <Text style={styles.pieceName} numberOfLines={2}>
                {item.name}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.insight}>
          <Text style={styles.insightEyebrow}>Styling Insight</Text>
          <Text style={styles.insightTitle}>{suggestion.insightTitle}</Text>
          <Text style={styles.insightBody}>{suggestion.insightBody}</Text>
        </View>

        {moreLikeThis.length ? (
          <>
            <Text style={styles.section}>More Like This</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.piecesRow}>
              {moreLikeThis.map((item) => (
                <View key={item.id} style={styles.moreCard}>
                  <SharpImage
                    source={item.image as any}
                    style={styles.moreThumb}
                    contentFit="contain"
                  />
                </View>
              ))}
            </ScrollView>
          </>
        ) : null}

        <Button
          label="Try This Look"
          style={styles.cta}
          onPress={() =>
            router.push({
              pathname: '/look/finalized',
              params: { from: 'journal', logId: log.id },
            })
          }
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screen,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screen - 8,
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
    paddingTop: spacing.md,
  },
  title: {
    ...typography.h2,
    marginTop: spacing.sm,
  },
  body: {
    ...typography.body,
  },
  section: {
    ...typography.eyebrow,
    marginTop: spacing.lg,
  },
  piecesRow: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  piece: {
    width: 104,
    gap: 6,
  },
  pieceThumb: {
    width: 104,
    height: 104,
    borderRadius: 14,
    backgroundColor: colors.cream,
  },
  pieceName: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  insight: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  insightEyebrow: {
    ...typography.eyebrow,
  },
  insightTitle: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  insightBody: {
    ...typography.body,
  },
  moreCard: {
    width: 88,
    height: 110,
    borderRadius: 14,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  moreThumb: {
    width: '100%',
    height: '100%',
  },
  cta: {
    marginTop: spacing.xl,
  },
});
