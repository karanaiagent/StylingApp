import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, fonts } from '@/theme/tokens';

type ProgressRingProps = {
  size?: number;
  progress: number;
  children?: ReactNode;
  showPercent?: boolean;
};

export function ProgressRing({
  size = 200,
  progress,
  children,
  showPercent = true,
}: ProgressRingProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = circumference * (1 - clamped);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.cream}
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
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
      {showPercent && !children ? (
        <Text style={styles.percent}>{Math.round(clamped * 100)}%</Text>
      ) : null}
      {showPercent && children ? (
        <View style={styles.percentOverlay}>
          <Text style={styles.percentSmall}>{Math.round(clamped * 100)}%</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  percent: {
    fontFamily: fonts.heading,
    fontSize: 36,
    color: colors.textPrimary,
  },
  percentOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentSmall: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: colors.ctaText,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowRadius: 6,
  },
});
