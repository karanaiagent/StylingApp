import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { ImageSourcePropType } from 'react-native';

import { colors, fonts, radii, spacing } from '@/theme/tokens';

type PolaroidStackProps = {
  sources: ImageSourcePropType[];
  caption?: string;
};

export function PolaroidStack({ sources, caption = 'Your style' }: PolaroidStackProps) {
  const cards = sources.slice(0, 3);

  return (
    <View style={styles.wrap}>
      {cards.map((source, index) => (
        <View
          key={index}
          style={[
            styles.card,
            index === 0 && styles.left,
            index === 1 && styles.center,
            index === 2 && styles.right,
          ]}>
          <Image source={source as any} style={styles.image} contentFit="cover" />
          {index === 1 ? <Text style={styles.caption}>{caption}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    width: 132,
    height: 168,
    backgroundColor: colors.background,
    borderRadius: radii.card,
    padding: spacing.sm,
    paddingBottom: spacing.xl,
    shadowColor: '#272421',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  left: {
    transform: [{ rotate: '-10deg' }, { translateX: -78 }],
    zIndex: 1,
  },
  center: {
    zIndex: 3,
    transform: [{ translateY: -6 }],
  },
  right: {
    transform: [{ rotate: '10deg' }, { translateX: 78 }],
    zIndex: 2,
  },
  image: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    backgroundColor: colors.cream,
  },
  caption: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontFamily: fonts.headingItalic,
    fontSize: 13,
    color: colors.gold,
  },
});
