import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

type WeatherCardProps = {
  tempC: number | null;
  city: string;
  advice: string;
};

export function WeatherCard({ tempC, city, advice }: WeatherCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Ionicons name="sunny-outline" size={22} color={colors.gold} />
        <Text style={styles.temp}>{tempC == null ? '—' : `${tempC}°C`}</Text>
        <Text style={styles.city}>{city}</Text>
      </View>
      <View style={styles.divider} />
      <Text style={styles.advice}>{advice}</Text>
      <Text style={styles.eyebrow}>A BRIGHTER YOU, TODAY</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  temp: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 32,
    color: colors.textPrimary,
  },
  city: {
    ...typography.body,
    marginLeft: 'auto',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
    marginVertical: spacing.xs,
  },
  advice: {
    ...typography.bodyPrimary,
  },
  eyebrow: {
    ...typography.eyebrow,
    marginTop: spacing.xs,
  },
});
