import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { FlatLay } from '@/components/look/FlatLay';
import { Button } from '@/components/ui/Button';
import { remixPiecesAsImages } from '@/data/mock-remix-looks';
import { contentPositionForFocus } from '@/lib/outfit-analysis';
import { resolveOutfitRenderUri } from '@/lib/wardrobe-image-store';
import { useLookStore } from '@/stores/look';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, spacing, typography } from '@/theme/tokens';

export default function RemixLookDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const look = useWardrobeStore((s) => s.getLookById(id));
  const outfits = useWardrobeStore((s) => s.outfits);
  const saved = useWardrobeStore((s) => s.isLookSaved(id));
  const toggleSaveLook = useWardrobeStore((s) => s.toggleSaveLook);

  if (!look || !look.pieces?.length) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.title}>Look not found</Text>
        <Button label="Back to Looks" onPress={() => router.replace('/(tabs)/looks')} />
      </View>
    );
  }

  // Prefer piece crop URI, then fall back to the source outfit photo.
  const resolvedLook = {
    ...look,
    pieces: look.pieces.map((piece) => {
      const outfitUri = outfits.find((row) => row.id === piece.outfitId)?.uri;
      const uri =
        resolveOutfitRenderUri(piece.id, piece.imageUri) ||
        resolveOutfitRenderUri(piece.outfitId, outfitUri || piece.imageUri) ||
        piece.imageUri;
      return { ...piece, imageUri: uri };
    }),
  };
  const items = remixPiecesAsImages(resolvedLook);
  const sources = Array.from(new Set(resolvedLook.pieces.map((p) => p.outfitIndex))).sort(
    (a, b) => a - b,
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/looks')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <FlatLay
          items={items}
          title={resolvedLook.title}
          showBrandMark={false}
          imageContentFit="cover"
        />

        <Text style={styles.title}>{resolvedLook.title}</Text>
        <Text style={styles.body}>{resolvedLook.description}</Text>
        <Text style={styles.occasion}>{resolvedLook.occasion}</Text>
        <Text style={styles.matchNote}>
          Mixed from your outfits {sources.map((n) => `#${n}`).join(' · ')} — cropped pieces from
          photos you uploaded, recombined into a new look.
        </Text>

        <Text style={styles.sources}>ITEMS IN THIS LOOK</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.itemRow}>
          {resolvedLook.pieces.map((piece) => (
            <View key={piece.id} style={styles.itemCard}>
              <Image
                source={{ uri: piece.imageUri }}
                style={styles.itemImage}
                contentFit="cover"
                contentPosition={contentPositionForFocus(piece.focus ?? 'center')}
                transition={0}
              />
              <Text style={styles.itemName} numberOfLines={2}>
                {piece.label}
              </Text>
              <Text style={styles.itemMeta}>
                {piece.category} · outfit #{piece.outfitIndex}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <Button
            label={saved ? 'Saved ✓' : 'Save My Look'}
            variant={saved ? 'secondary' : 'primary'}
            onPress={() => toggleSaveLook(look.id)}
          />
          <Button
            label="Wear Today"
            variant="secondary"
            onPress={() => {
              const pinned = useLookStore.getState().setTodayFromRemix(resolvedLook);
              if (!pinned) return;
              // Same look on Today + Home — replace so back stack stays clean.
              router.replace('/look/today');
            }}
          />
          <Button
            label="Need one more piece? Smart Buy"
            variant="secondary"
            onPress={() => router.push('/wardrobe/insights')}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screen,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.screen - 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  title: {
    ...typography.h1,
  },
  body: {
    ...typography.body,
  },
  occasion: {
    ...typography.caption,
    color: colors.gold,
    fontFamily: typography.link.fontFamily,
  },
  matchNote: {
    ...typography.caption,
  },
  sources: {
    ...typography.eyebrow,
    marginTop: spacing.lg,
  },
  itemRow: {
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  itemCard: {
    width: 96,
    gap: spacing.xs,
  },
  itemImage: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#FAF7F3',
  },
  itemName: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  itemMeta: {
    ...typography.caption,
    fontSize: 11,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
