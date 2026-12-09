import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FlatLay } from '@/components/look/FlatLay';
import { remixPiecesAsImages, type RemixLook } from '@/data/mock-remix-looks';
import { resolveOutfitRenderUri } from '@/lib/wardrobe-image-store';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

type LookGridCardProps = {
  look: RemixLook;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
};

/** Soft item line like Figma: "cream knit & tailored trousers". */
function displayItemsLine(look: RemixLook) {
  const labels = (look.pieces ?? [])
    .map((piece) => piece.label.replace(/\s*#\d+\s*$/i, '').trim())
    .filter(Boolean);
  if (!labels.length) {
    return look.shortItemsLine.replace(/\s*#\d+/g, '');
  }
  const soft = labels.map((label) => label.toLowerCase());
  if (soft.length === 1) return soft[0]!;
  if (soft.length === 2) return `${soft[0]} & ${soft[1]}`;
  return `${soft[0]} & ${soft[1]}…`;
}

/**
 * Grid card for a remix look — cover is always a collage of the user's
 * uploaded pieces, never stock fashion heroes.
 */
export function LookGridCard({ look, saved, onPress, onToggleSave }: LookGridCardProps) {
  const outfits = useWardrobeStore((s) => s.outfits);

  const resolvedLook = useMemo(() => {
    const pieces = (look.pieces ?? []).map((piece) => {
      const outfitUri = outfits.find((row) => row.id === piece.outfitId)?.uri;
      const uri =
        resolveOutfitRenderUri(piece.id, piece.imageUri) ||
        resolveOutfitRenderUri(piece.outfitId, outfitUri || piece.imageUri) ||
        piece.imageUri;
      return { ...piece, imageUri: uri };
    });
    return { ...look, pieces };
  }, [look, outfits]);

  const items = remixPiecesAsImages(resolvedLook);
  const title = resolvedLook.title?.trim() || 'Your look';
  const line = displayItemsLine(resolvedLook);

  return (
    <View style={styles.card}>
      <FlatLay
        items={items}
        saved={saved}
        onToggleSave={onToggleSave}
        onPress={onPress}
        accessibilityLabel={`Open ${title}`}
        showBrandMark={false}
        aspectRatio={0.86}
        imageContentFit="cover"
      />

      <Pressable accessibilityRole="button" onPress={onPress} style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.line} numberOfLines={2}>
          {line}
        </Text>
        <Text style={styles.owned} numberOfLines={1}>
          From your wardrobe
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  copy: {
    gap: 2,
    paddingHorizontal: 2,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  line: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  owned: {
    ...typography.caption,
    fontSize: 11,
    color: colors.placeholder,
    marginTop: 2,
  },
});
