import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

type ConfirmDeleteSheetProps = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  savedLooksCount?: number;
};

export function ConfirmDeleteSheet({
  visible,
  onCancel,
  onConfirm,
  savedLooksCount = 0,
}: ConfirmDeleteSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.iconWrap}>
            <Ionicons name="trash-outline" size={22} color={colors.error} />
          </View>
          <Text style={styles.title}>Are you sure you want to delete this item?</Text>
          <Text style={styles.body}>
            This item will be permanently removed from your wardrobe.
            {savedLooksCount > 0
              ? ` It's part of ${savedLooksCount} saved look${savedLooksCount === 1 ? '' : 's'}.`
              : ''}
          </Text>
          <View style={styles.row}>
            <Button label="Cancel" variant="secondary" onPress={onCancel} style={styles.half} />
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              style={({ pressed }) => [styles.deleteBtn, pressed && styles.deletePressed]}>
              <Ionicons name="trash-outline" size={16} color={colors.ctaText} />
              <Text style={styles.deleteLabel}>Delete</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.dimOverlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.photo,
    borderTopRightRadius: radii.photo,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.divider,
    marginBottom: spacing.sm,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F8E8E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  body: {
    ...typography.body,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.sm,
  },
  half: {
    flex: 1,
  },
  deleteBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: radii.button,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  deletePressed: {
    opacity: 0.9,
  },
  deleteLabel: {
    ...typography.cta,
  },
});
