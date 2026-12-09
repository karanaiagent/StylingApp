import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { colors, fonts, typography } from '@/theme/tokens';

type UploadProgressRingProps = {
  uploaded: number;
  size?: number;
};

export function UploadProgressRing({ uploaded, size = 160 }: UploadProgressRingProps) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, uploaded / FIRST_UPLOAD_TARGET);
  const offset = circumference * (1 - progress);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.goldMuted}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.gold}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={styles.count}>
        {uploaded} / {FIRST_UPLOAD_TARGET}
      </Text>
      <Text style={styles.label}>OUTFITS UPLOADED</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 32,
    color: colors.textPrimary,
  },
  label: {
    ...typography.eyebrow,
    marginTop: 4,
    fontSize: 10,
  },
});
