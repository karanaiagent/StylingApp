import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { BodyShapeIllustration } from '@/components/onboarding/BodyShapeIllustration';
import { colors, fonts } from '@/theme/tokens';

type BodyShapeCardProps = {
  id: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

const GLYPH: Record<string, string> = {
  hourglass: '#C45C4A',
  triangle: '#D08A3C',
  round: '#6B9B6E',
  rectangle: '#5B7C99',
  inverted_triangle: '#8B6BB0',
};

function ShapeGlyph({ id }: { id: string }) {
  const color = GLYPH[id] ?? colors.primary;
  const size = 12;
  if (id === 'hourglass') {
    return (
      <Svg width={size} height={size} viewBox="0 0 14 14">
        <Path d="M2 1.5h10L8 7l4 5.5H2L6 7 2 1.5z" fill={color} />
      </Svg>
    );
  }
  if (id === 'triangle') {
    return (
      <Svg width={size} height={size} viewBox="0 0 14 14">
        <Path d="M7 1.5L13 12.5H1L7 1.5z" fill={color} />
      </Svg>
    );
  }
  if (id === 'round') {
    return (
      <Svg width={size} height={size} viewBox="0 0 14 14">
        <Ellipse cx="7" cy="7" rx="5.2" ry="6" fill={color} />
      </Svg>
    );
  }
  if (id === 'rectangle') {
    return (
      <Svg width={size} height={size} viewBox="0 0 14 14">
        <Rect x="3.5" y="1.5" width="7" height="11" rx="1" fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14">
      <Path d="M1 1.5h12L7 12.5 1 1.5z" fill={color} />
    </Svg>
  );
}

export function BodyShapeCard({ id, label, selected, onPress, style }: BodyShapeCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.card, style, selected && styles.cardSelected]}>
      {selected ? (
        <View style={styles.badge} pointerEvents="none">
          <Ionicons name="checkmark" size={12} color={colors.ctaText} />
        </View>
      ) : null}

      <View style={styles.illustration}>
        <BodyShapeIllustration id={id} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.glyphWrap}>
          <ShapeGlyph id={id} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Width is set by the parent row (fixed in the top row, content-sized in the bottom row).
  card: {
    padding: 7,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E6E0DA',
    backgroundColor: colors.background,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardSelected: {
    borderColor: colors.gold,
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 3,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustration: {
    height: 132,
    borderRadius: 11,
    backgroundColor: '#F5F2EE',
    paddingTop: 10,
    paddingBottom: 4,
    overflow: 'hidden',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
    paddingTop: 9,
    paddingBottom: 3,
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textPrimary,
    includeFontPadding: false,
    flexShrink: 1,
  },
  glyphWrap: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
