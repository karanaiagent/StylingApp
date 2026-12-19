import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TodayOutfitHero } from '@/components/look/TodayOutfitHero';
import type { RemixLook } from '@/data/mock-remix-looks';
import { resolvedLookCoverUri } from '@/lib/look-cover';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

type LookGridCardProps = {
  look: RemixLook;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
};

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

export function resolveLookCoverUri(
  look: RemixLook,
  _outfits: { id: string; uri: string }[] = [],
) {
  return resolvedLookCoverUri(look);
}

/** Grid card for one generated look, shown as a single cover image. */
export function LookGridCard({ look, saved, onPress, onToggleSave }: LookGridCardProps) {
  const outfits = useWardrobeStore((s) => s.outfits);
  const coverUri = useMemo(() => resolveLookCoverUri(look, outfits), [look, outfits]);
  const title = look.title?.trim() || 'Your look';
  const line = displayItemsLine(look);

  return (
    <View style={styles.card}>
      <TodayOutfitHero
        imageUri={coverUri}
        saved={saved}
        onToggleSave={onToggleSave}
        onPress={onPress}
        aspectRatio={0.72}
      />

      <Pressable accessibilityRole="button" onPress={onPress} style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.line} numberOfLines={2}>
          {line}
        </Text>
        <Text style={styles.owned} numberOfLines={1}>
          One look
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
