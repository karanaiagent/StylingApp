import { Platform } from 'react-native';
import { Image, type ImageProps } from 'expo-image';

/**
 * Local product images look softer when expo-image downscales aggressively
 * or fades in. Prefer full-res decode and no transition for wardrobe/looks.
 * On web, allow downscaling — blocking it can leave user photo tiles blank.
 */
export function SharpImage({ style, ...rest }: ImageProps) {
  return (
    <Image
      {...rest}
      style={style}
      allowDownscaling={Platform.OS === 'web'}
      cachePolicy="memory-disk"
      transition={0}
      priority="high"
    />
  );
}
