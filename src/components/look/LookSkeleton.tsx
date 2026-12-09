import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme/tokens';

export function LookSkeleton() {
  return (
    <View style={styles.wrap}>
      <View style={styles.hero} />
      <View style={styles.row}>
        <View style={[styles.card, { flex: 2 }]} />
        <View style={[styles.card, { flex: 1 }]} />
      </View>
      <View style={styles.row}>
        <View style={[styles.card, { flex: 1 }]} />
        <View style={[styles.card, { flex: 1 }]} />
      </View>
      <View style={styles.row}>
        <View style={[styles.card, { flex: 1, height: 72 }]} />
        <View style={[styles.card, { flex: 1.3, height: 72 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  hero: {
    aspectRatio: 1,
    borderRadius: radii.photo,
    backgroundColor: colors.cream,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  card: {
    height: 96,
    borderRadius: radii.card,
    backgroundColor: colors.cream,
  },
});
