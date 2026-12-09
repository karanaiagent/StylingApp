import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import type { ImageContentPosition } from 'expo-image';

import { SharpImage } from '@/components/ui/SharpImage';
import type { WardrobeItem } from '@/data/mock-looks';
import { colors, fonts, radii, spacing } from '@/theme/tokens';

type FlatLayItem = WardrobeItem & {
  contentPosition?: ImageContentPosition;
};

type FlatLayProps = {
  /** Exact pieces shown in this look — used for both collage and slot cards */
  items: FlatLayItem[];
  title?: string;
  saved?: boolean;
  onToggleSave?: () => void;
  /** Opens the look — sibling to the heart, never nests pressables (web-safe). */
  onPress?: () => void;
  accessibilityLabel?: string;
  showBrandMark?: boolean;
  aspectRatio?: number;
  /** User outfit photos look better cropped; product cutouts stay contain. */
  imageContentFit?: 'contain' | 'cover';
  style?: StyleProp<ViewStyle>;
};

/**
 * Builds the hero flat-lay from the same wardrobe item images shown below,
 * so the outfit collage and item breakdown always match.
 */
export function FlatLay({
  items,
  title,
  saved = false,
  onToggleSave,
  onPress,
  accessibilityLabel,
  showBrandMark = true,
  aspectRatio = 1,
  imageContentFit = 'contain',
  style,
}: FlatLayProps) {
  const pieces = items.slice(0, 6);

  return (
    <View style={[styles.wrap, { aspectRatio }, style]}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? title ?? 'Open look'}
          onPress={onPress}
          style={styles.tapArea}
        />
      ) : null}

      <View style={styles.grid} pointerEvents="none">
        {pieces.map((item, index) => (
          <View key={item.id} style={[styles.tile, pieceStyle(pieces.length, index)]}>
            <SharpImage
              source={item.image as any}
              style={styles.tileImage}
              contentFit={imageContentFit}
              contentPosition={item.contentPosition ?? 'center'}
            />
          </View>
        ))}
      </View>

      {/* Very light veil only at the bottom for title readability */}
      {title ? (
        <LinearGradient
          colors={['transparent', 'rgba(39,36,33,0.18)']}
          locations={[0.62, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}

      {onToggleSave ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Unsave look' : 'Save look'}
          hitSlop={8}
          onPress={onToggleSave}
          style={styles.heart}>
          <Ionicons
            name={saved ? 'heart' : 'heart-outline'}
            size={20}
            color={saved ? colors.error : colors.primary}
          />
        </Pressable>
      ) : null}

      {showBrandMark ? (
        <View style={styles.brandMark} pointerEvents="none">
          <Text style={styles.brandLine}>Look Good</Text>
          <Text style={styles.brandLine}>Do Good</Text>
        </View>
      ) : null}

      {title ? (
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title}>{title}</Text>
        </View>
      ) : null}
    </View>
  );
}

function pieceStyle(count: number, index: number) {
  if (count <= 1) return styles.solo;
  if (count === 2) return styles.half;
  if (count === 3) {
    if (index === 0) return styles.heroWide;
    return styles.third;
  }
  if (count === 4) return styles.quarter;
  if (index === 0) return styles.heroMain;
  return styles.satellite;
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.cream,
    borderRadius: radii.photo,
    overflow: 'hidden',
    position: 'relative',
  },
  tapArea: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  grid: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.sm,
    gap: 6,
    alignContent: 'center',
    justifyContent: 'center',
  },
  tile: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FAF7F3',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  solo: {
    width: '92%',
    height: '92%',
  },
  half: {
    width: '48%',
    height: '74%',
  },
  heroWide: {
    width: '100%',
    height: '52%',
  },
  third: {
    width: '48.5%',
    height: '38%',
  },
  quarter: {
    width: '48.5%',
    height: '48%',
  },
  heroMain: {
    width: '62%',
    height: '74%',
  },
  satellite: {
    width: '30%',
    height: '34%',
  },
  heart: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    zIndex: 2,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  brandMark: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    alignItems: 'flex-end',
  },
  brandLine: {
    fontFamily: fonts.headingItalic,
    fontSize: 13,
    lineHeight: 16,
    color: colors.gold,
  },
  titleWrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 26,
    color: colors.ctaText,
  },
});
