import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  light?: boolean;
};

const sizeMap = {
  sm: { style: 18, muse: 20 },
  md: { style: 22, muse: 26 },
  lg: { style: 28, muse: 32 },
} as const;

export function BrandLogo({ size = 'md', style, light = false }: BrandLogoProps) {
  const sizes = sizeMap[size];
  const color = light ? colors.ctaText : colors.textPrimary;

  return (
    <View style={[styles.row, style]}>
      <Text
        style={{
          fontFamily: fonts.logoStyle,
          fontSize: sizes.style,
          letterSpacing: 4,
          color,
          textTransform: 'uppercase',
        }}>
        Style
      </Text>
      <Text
        style={{
          fontFamily: fonts.logoMuse,
          fontSize: sizes.muse,
          color,
          marginLeft: 4,
        }}>
        muse
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
});
