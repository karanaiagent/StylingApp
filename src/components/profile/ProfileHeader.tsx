import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeBack } from '@/lib/nav';
import { colors, fonts, sizes, spacing } from '@/theme/tokens';

type ProfileHeaderProps = {
  title: string;
  rightLabel?: string;
  onRightPress?: () => void;
  fallbackHref?: string;
};

export function ProfileHeader({
  title,
  rightLabel,
  onRightPress,
  fallbackHref = '/(tabs)/profile',
}: ProfileHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, spacing.sm) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => safeBack(fallbackHref)}
        style={styles.side}>
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {rightLabel && onRightPress ? (
        <Pressable accessibilityRole="button" onPress={onRightPress} style={styles.sideRight}>
          <Text style={styles.right}>{rightLabel}</Text>
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
  },
  side: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideRight: {
    minWidth: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 4,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
  },
  right: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.primary,
  },
});
