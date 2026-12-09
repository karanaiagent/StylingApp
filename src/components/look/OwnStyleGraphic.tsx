import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, fonts, spacing } from '@/theme/tokens';

export function OwnStyleGraphic() {
  return (
    <View style={styles.wrap}>
      <Svg width={220} height={220} viewBox="0 0 220 220">
        <Circle cx="110" cy="110" r="104" fill={colors.cream} />
        <Path
          d="M40 120 C70 70, 110 160, 150 90 C170 60, 190 100, 180 130"
          stroke={colors.goldMuted}
          strokeWidth="2"
          fill="none"
        />
        <Path
          d="M55 150 C90 110, 120 170, 165 120"
          stroke={colors.border}
          strokeWidth="1.5"
          fill="none"
        />
        <Circle cx="168" cy="68" r="3" fill={colors.gold} />
        <Circle cx="52" cy="74" r="2.5" fill={colors.gold} />
        <Path
          d="M108 58 C108 58 102 64 108 72 C114 64 108 58 108 58Z"
          fill={colors.gold}
        />
      </Svg>
      <View style={styles.copy} pointerEvents="none">
        <Text style={styles.line}>Own your</Text>
        <Text style={styles.lineItalic}>style</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    position: 'absolute',
    alignItems: 'center',
    gap: spacing.xs,
  },
  line: {
    fontFamily: fonts.heading,
    fontSize: 34,
    lineHeight: 38,
    color: colors.textPrimary,
  },
  lineItalic: {
    fontFamily: fonts.headingItalic,
    fontSize: 36,
    lineHeight: 40,
    color: colors.primary,
  },
});
