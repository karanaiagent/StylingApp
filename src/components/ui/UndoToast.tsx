import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/stores/toast';
import { colors, fonts, radii, spacing } from '@/theme/tokens';

export function UndoToast() {
  const insets = useSafeAreaInsets();
  const message = useToastStore((s) => s.message);
  const action = useToastStore((s) => s.action);
  const hide = useToastStore((s) => s.hide);

  if (!message) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, spacing.lg) + 64 }]}>
      <View style={styles.pill}>
        <Ionicons name="checkmark-circle" size={18} color={colors.ctaText} />
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              action.onPress();
              hide();
            }}
            hitSlop={8}>
            <Text style={styles.undo}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    zIndex: 50,
  },
  pill: {
    backgroundColor: colors.textPrimary,
    borderRadius: radii.pill,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  message: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.ctaText,
  },
  undo: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.ctaText,
    textDecorationLine: 'underline',
  },
});
