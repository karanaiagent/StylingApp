import { StyleSheet, View } from 'react-native';

import { colors, radii } from '@/theme/tokens';

type ProgressBarProps = {
  progress: number;
};

export function ProgressBar({ progress }: ProgressBarProps) {
  const width = `${Math.max(0, Math.min(1, progress)) * 100}%`;
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: width as `${number}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.gold,
  },
});
