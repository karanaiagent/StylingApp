import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

import { colors, fonts, radii, spacing } from '@/theme/tokens';

type TodayOutfitHeroProps = {
  imageUri: string;
  title?: string;
  saved?: boolean;
  onToggleSave?: () => void;
  onPress?: () => void;
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Single full-outfit photo from the user's wardrobe — never a multi-tile collage.
 */
export function TodayOutfitHero({
  imageUri,
  title,
  saved = false,
  onToggleSave,
  onPress,
  aspectRatio = 0.85,
  style,
}: TodayOutfitHeroProps) {
  const body = (
    <View style={[styles.wrap, { aspectRatio }, style]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          contentFit="cover"
          contentPosition="center"
          transition={0}
        />
      ) : (
        <View style={styles.image} />
      )}

      {title ? (
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title}>{title}</Text>
        </View>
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
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title ? `Open ${title}` : "Open today's look"}
      onPress={onPress}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: radii.photo,
    overflow: 'hidden',
    backgroundColor: colors.cream,
    position: 'relative',
  },
  image: {
    ...StyleSheet.absoluteFill,
  },
  titleWrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 30,
    color: colors.ctaText,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heart: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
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
});
