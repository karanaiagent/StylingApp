import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { SharpImage } from '@/components/ui/SharpImage';
import { detectedItemSource } from '@/data/mock-daily-log';
import { useJournalStore } from '@/stores/journal';
import { colors, radii, sizes, spacing, typography } from '@/theme/tokens';

export default function OutfitLoggedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ logId?: string }>();
  const logId = typeof params.logId === 'string' ? params.logId : '';
  const log = useJournalStore((s) => s.getLogById(logId));
  const ensureCompare = useJournalStore((s) => s.ensureCompare);
  const streakDays = useJournalStore((s) => s.streakDays);
  const [toastVisible, setToastVisible] = useState(streakDays >= 1);
  const scale = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 140 });
  }, [scale]);

  useEffect(() => {
    if (!toastVisible) return;
    const id = setTimeout(() => setToastVisible(false), 2800);
    return () => clearTimeout(id);
  }, [toastVisible]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!log) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.title}>Log not found</Text>
        <Button label="Back to Home" onPress={() => router.replace('/(tabs)/home')} />
      </View>
    );
  }

  const openCalendar = () => {
    // Push so journal back returns here (Outfit Logged), not Home.
    router.push('/journal');
  };

  const openSuggested = () => {
    ensureCompare(log.id);
    router.push({
      pathname: '/journal/suggested',
      params: { logId: log.id },
    });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/(tabs)/home')}
        style={styles.back}>
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </Pressable>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.iconWrap, iconStyle]}>
          <Ionicons name="checkmark" size={36} color={colors.ctaText} />
        </Animated.View>
        <Text style={styles.title}>Outfit Logged!</Text>
        <Text style={styles.body}>
          Your outfit has been added to your photo journal and wardrobe.
        </Text>

        <Text style={styles.section}>
          Detected Items ({log.detectedItems.length})
        </Text>
        <View style={styles.cards}>
          {log.detectedItems.map((item) => {
            const source = detectedItemSource(item);
            return (
              <View key={item.id} style={styles.card}>
                {source ? (
                  <SharpImage source={source as any} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={styles.thumb} />
                )}
                <View style={styles.cardCopy}>
                  <View style={styles.nameRow}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {item.isNew ? (
                      <View style={styles.newPill}>
                        <Text style={styles.newText}>NEW</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.caption}>{item.caption}</Text>
                </View>
                <Ionicons name="pencil-outline" size={16} color={colors.textSecondary} />
              </View>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Button label="View Progress" onPress={openCalendar} />
          <Button
            label="See AI Suggested Look"
            variant="secondary"
            onPress={openSuggested}
          />
          <Button
            label="Done"
            variant="text"
            onPress={() => router.replace('/(tabs)/home')}
          />
        </View>
      </ScrollView>

      {toastVisible && streakDays >= 1 ? (
        <View style={[styles.toast, { bottom: insets.bottom + spacing.lg }]}>
          <Text style={styles.toastText}>Style streak: {streakDays} days</Text>
        </View>
      ) : null}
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
  back: {
    width: 44,
    height: 44,
    marginLeft: spacing.screen - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: sizes.successIcon,
    height: sizes.successIcon,
    borderRadius: sizes.successIcon / 2,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    maxWidth: 300,
  },
  section: {
    ...typography.eyebrow,
    alignSelf: 'flex-start',
    marginTop: spacing.xl,
  },
  cards: {
    width: '100%',
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  itemName: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  newPill: {
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  newText: {
    ...typography.caption,
    color: colors.ctaText,
    fontSize: 10,
  },
  caption: {
    ...typography.caption,
  },
  actions: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
  toast: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    backgroundColor: colors.textPrimary,
    borderRadius: 14,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  toastText: {
    ...typography.caption,
    color: colors.ctaText,
    textAlign: 'center',
  },
});
