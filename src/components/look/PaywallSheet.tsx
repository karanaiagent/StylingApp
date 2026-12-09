import { Modal, Pressable, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { BASIC_DAILY_LIMIT } from '@/data/mock-looks';
import { colors, radii, spacing, typography } from '@/theme/tokens';

type PaywallSheetProps = {
  visible: boolean;
  onClose: () => void;
  reason?: 'limit' | 'smart_buy' | string;
};

export function PaywallSheet({ visible, onClose, reason = 'limit' }: PaywallSheetProps) {
  const title =
    reason === 'smart_buy'
      ? 'Unlock Wardrobe Insights'
      : reason === 'weekly_insights'
        ? 'Unlock full weekly insights'
        : 'Upgrade for unlimited looks';
  const body =
    reason === 'smart_buy'
      ? 'Pro unlocks Smart Buy, wardrobe gaps, and shopping recommendations matched to what you already own.'
      : reason === 'weekly_insights'
        ? 'Pro unlocks the full weekly recap — every insight plus pieces you haven’t worn.'
        : `You've used ${BASIC_DAILY_LIMIT} of ${BASIC_DAILY_LIMIT} looks today. Pro unlocks unlimited alternate and occasion suggestions.`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          <Text style={styles.note}>
            Real checkout is not connected yet. Pro will unlock through App Store / Play billing
            (or Razorpay) once the payment gateway is added — Upgrade no longer grants free Pro.
          </Text>
          <Button label="Got it" onPress={onClose} />
          <Button label="Maybe Later" variant="secondary" onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.photo,
    borderTopRightRadius: radii.photo,
    padding: spacing.xxl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  title: {
    ...typography.title,
  },
  body: {
    ...typography.body,
  },
  note: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
