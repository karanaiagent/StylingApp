import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, radii, spacing, typography } from '@/theme/tokens';

type WeatherTipRowProps = {
  tempF: number | null;
  condition: string;
  tip: string;
};

export function WeatherTipRow({ tempF, condition, tip }: WeatherTipRowProps) {
  return (
    <View style={styles.row}>
      <View style={[styles.card, styles.weather]}>
        <Ionicons name="partly-sunny-outline" size={20} color={colors.gold} />
        <View style={styles.weatherCopy}>
          <Text style={styles.temp}>{tempF == null ? '—' : `${tempF}°F`}</Text>
          <Text style={styles.condition}>{condition}</Text>
        </View>
      </View>
      <View style={[styles.card, styles.tip]}>
        <Text style={styles.tipLabel}>Styling Tip</Text>
        <Text style={styles.tipBody}>{tip}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  weather: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  weatherCopy: {
    flex: 1,
    gap: 2,
  },
  temp: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  condition: {
    ...typography.caption,
  },
  tip: {
    flex: 1.35,
    gap: spacing.xs,
  },
  tipLabel: {
    ...typography.fieldTitle,
    fontSize: 11,
  },
  tipBody: {
    ...typography.caption,
    color: colors.textPrimary,
  },
});
