import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { SharpImage } from '@/components/ui/SharpImage';
import { Button } from '@/components/ui/Button';
import { detectedItemSource } from '@/data/mock-daily-log';
import { resolveCompareLookItems } from '@/lib/journal-detect';
import { safeBack } from '@/lib/nav';
import { useJournalStore } from '@/stores/journal';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

function formatLogDate(dateKey: string) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y!, (m ?? 1) - 1, d ?? 1);
  return {
    title: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    weekday: date.toLocaleDateString('en-US', { weekday: 'long' }),
  };
}

export default function JournalLogDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ logId?: string }>();
  const logId = typeof params.logId === 'string' ? params.logId : '';
  const log = useJournalStore((s) => s.getLogById(logId));
  const ensureCompare = useJournalStore((s) => s.ensureCompare);
  const compare = useJournalStore((s) => s.compareByLogId[logId]);
  const logPhotoUri = useJournalStore((s) => s.logPhotoUri);

  if (!log) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Outfit not found</Text>
        <Button label="Back to Journal" onPress={() => router.replace('/journal')} />
      </View>
    );
  }

  const labels = formatLogDate(log.date);
  const suggestion = compare ?? (logId ? ensureCompare(logId) : null);
  const previewItems = suggestion
    ? resolveCompareLookItems(
        {
          itemIds: (suggestion.coverItems ?? suggestion.itemIds).slice(0, 4),
          imagesById: suggestion.imagesById,
          labelsById: suggestion.labelsById,
        },
        useWardrobeStore.getState().closetItems(),
      )
    : [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/journal')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{labels.title}</Text>
          <Text style={styles.weekday}>{labels.weekday}</Text>
        </View>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image
            source={{ uri: logPhotoUri(log) }}
            style={styles.heroImage}
            contentFit="cover"
          />
        </View>

        <Text style={styles.description}>{log.woreDescription}</Text>

        <Text style={styles.section}>Detected Items</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.itemsRow}>
          {log.detectedItems.map((item) => {
            const source = detectedItemSource(item);
            return (
              <View key={item.id} style={styles.itemCard}>
                {source ? (
                  <SharpImage
                    source={source as any}
                    style={styles.itemThumb}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.itemThumb} />
                )}
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.itemCaption} numberOfLines={1}>
                  {item.caption}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            ensureCompare(log.id);
            router.push({
              pathname: '/journal/suggested',
              params: { logId: log.id },
            });
          }}
          style={styles.suggestCard}>
          <View style={styles.suggestCopy}>
            <Text style={styles.suggestEyebrow}>AI Suggested Look</Text>
            <Text style={styles.suggestTitle}>See a refined take on this outfit</Text>
            <Text style={styles.suggestCta}>Compare with suggestion →</Text>
          </View>
          <View style={styles.suggestThumbs}>
            {previewItems.slice(0, 2).map((item) => (
              <SharpImage
                key={item.id}
                source={item.image as any}
                style={styles.suggestThumb}
                contentFit="contain"
              />
            ))}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Pressable>

        <Button
          label="View Suggested Look"
          onPress={() => {
            ensureCompare(log.id);
            router.push({
              pathname: '/journal/suggested',
              params: { logId: log.id },
            });
          }}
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
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    ...typography.title,
  },
  weekday: {
    ...typography.caption,
  },
  content: {
    paddingHorizontal: spacing.screen,
    gap: spacing.lg,
    paddingTop: spacing.md,
  },
  hero: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: radii.photo,
    overflow: 'hidden',
    backgroundColor: colors.cream,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  description: {
    ...typography.body,
    fontFamily: fonts.headingItalic,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  section: {
    ...typography.eyebrow,
  },
  itemsRow: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  itemCard: {
    width: 96,
    gap: 4,
  },
  itemThumb: {
    width: 96,
    height: 96,
    borderRadius: 14,
    backgroundColor: colors.cream,
  },
  itemName: {
    ...typography.caption,
    color: colors.textPrimary,
    fontFamily: typography.link.fontFamily,
  },
  itemCaption: {
    ...typography.caption,
    fontSize: 11,
  },
  suggestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  suggestCopy: {
    flex: 1,
    gap: 4,
  },
  suggestEyebrow: {
    ...typography.eyebrow,
    fontSize: 11,
  },
  suggestTitle: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  suggestCta: {
    ...typography.caption,
    color: colors.primary,
  },
  suggestThumbs: {
    flexDirection: 'row',
    gap: 4,
  },
  suggestThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
});
