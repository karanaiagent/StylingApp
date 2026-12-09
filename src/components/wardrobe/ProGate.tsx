import { type ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { Button } from '@/components/ui/Button';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { useLookStore } from '@/stores/look';
import { radii, spacing, typography } from '@/theme/tokens';

type ProGateProps = {
  feature?: string;
  children: ReactNode;
  /** Compact locked card for hub previews */
  preview?: ReactNode;
};

export function ProGate({ children, preview }: ProGateProps) {
  const isPro = useLookStore((s) => s.plan === 'pro');
  const [paywall, setPaywall] = useState(false);

  if (isPro) return <>{children}</>;

  return (
    <View style={styles.wrap}>
      <View style={styles.locked}>{preview ?? children}</View>
      <BlurView intensity={28} tint="light" style={StyleSheet.absoluteFill} />
      <View style={styles.overlay}>
        <Text style={styles.lockTitle}>Pro feature</Text>
        <Text style={styles.lockBody}>
          Unlock Wardrobe Insights & Smart Buy to see gaps and shop missing pieces.
        </Text>
        <Button label="Upgrade to Pro" onPress={() => setPaywall(true)} />
      </View>
      <PaywallSheet
        visible={paywall}
        onClose={() => setPaywall(false)}
        reason="smart_buy"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radii.card,
    overflow: 'hidden',
    minHeight: 160,
  },
  locked: {
    opacity: 0.55,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  lockTitle: {
    ...typography.title,
    fontSize: 20,
  },
  lockBody: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
