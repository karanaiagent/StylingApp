import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeBack } from '@/lib/nav';
import { colors, sizes, spacing } from '@/theme/tokens';

type ScreenHeaderProps = {
  onBack?: () => void;
  hideBack?: boolean;
  /** Used when there is no navigation history */
  fallbackHref?: string;
};

export function ScreenHeader({
  onBack,
  hideBack = false,
  fallbackHref = '/(auth)/splash',
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, spacing.sm) }]}>
      {hideBack ? (
        <View style={styles.placeholder} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={() => (onBack ? onBack() : safeBack(fallbackHref))}
          style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
    justifyContent: 'center',
  },
  back: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    height: sizes.headerHit,
  },
});
