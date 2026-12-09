import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlatLay } from '@/components/look/FlatLay';
import { OwnStyleGraphic } from '@/components/look/OwnStyleGraphic';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { resolveCompareLookItems } from '@/lib/journal-detect';
import { useJournalStore } from '@/stores/journal';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, sizes, spacing, typography } from '@/theme/tokens';

export default function LookFinalizedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ from?: string; logId?: string }>();
  const fromJournal = params.from === 'journal';
  const logId = typeof params.logId === 'string' ? params.logId : '';
  const compare = useJournalStore((s) => (logId ? s.compareByLogId[logId] : undefined));
  const items = useMemo(() => {
    if (!compare) return [];
    return resolveCompareLookItems(
      {
        itemIds: compare.coverItems?.length ? compare.coverItems : compare.itemIds,
        imagesById: compare.imagesById,
        labelsById: compare.labelsById,
      },
      useWardrobeStore.getState().closetItems(),
    );
  }, [compare]);
  const [rating, setRating] = useState(0);
  const scale = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 140 });
  }, [scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const goHome = () => {
    if (router.canDismiss()) {
      router.dismissTo('/(tabs)/home' as any);
      return;
    }
    router.replace('/(tabs)/home');
  };

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.bottomCta }]}>
      <ScreenHeader fallbackHref={fromJournal ? '/journal' : '/look/today'} />
      <View style={styles.content}>
        <Animated.View style={[styles.iconWrap, iconStyle]}>
          <Ionicons name="checkmark" size={36} color={colors.ctaText} />
        </Animated.View>
        <Text style={styles.title}>Look Finalized!</Text>
        <Text style={styles.subtitle}>
          {fromJournal
            ? 'Your suggested look is ready. Own it today.'
            : "You're all set. Have a great day!"}
        </Text>

        {fromJournal && items.length ? (
          <FlatLay
            items={items}
            showBrandMark={false}
            aspectRatio={1.1}
            style={styles.flatLay}
            imageContentFit="cover"
          />
        ) : (
          <OwnStyleGraphic />
        )}

        {fromJournal ? (
          <View style={styles.ratingBlock}>
            <Text style={styles.ratingLabel}>Rate your style</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${value} stars`}
                  onPress={() => setRating(value)}
                  hitSlop={6}>
                  <Ionicons
                    name={value <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={colors.gold}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.caption}>Same outfit. A more confident you.</Text>
            <View style={styles.line} />
          </View>
        )}
      </View>
      <Button label="Back to Home" onPress={goHome} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  iconWrap: {
    width: sizes.successIcon,
    height: sizes.successIcon,
    borderRadius: sizes.successIcon / 2,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
  },
  flatLay: {
    width: '100%',
    maxWidth: 320,
  },
  ratingBlock: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  ratingLabel: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  stars: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.sm,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
  },
  caption: {
    fontFamily: fonts.headingItalic,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
