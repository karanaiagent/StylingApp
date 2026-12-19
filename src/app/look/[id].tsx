import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { TodayOutfitHero } from '@/components/look/TodayOutfitHero';
import { resolveLookCoverUri } from '@/components/looks/LookGridCard';
import { Button } from '@/components/ui/Button';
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

  if (!look) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.title}>Look not found</Text>
        <Button label="Back to Looks" onPress={() => router.replace('/(tabs)/looks')} />
      </View>
    );
  }

  const coverUri = resolveLookCoverUri(look, outfits);
  if (!coverUri) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.title}>Look not found</Text>
        <Button label="Back to Looks" onPress={() => router.replace('/(tabs)/looks')} />
      </View>
    );
  }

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
        <TodayOutfitHero
          imageUri={coverUri}
          title={look.title}
          saved={saved}
          onToggleSave={() => toggleSaveLook(look.id)}
          aspectRatio={0.72}
        />

        <Text style={styles.title}>{look.title}</Text>
        <Text style={styles.body}>{look.description}</Text>
        <Text style={styles.occasion}>{look.occasion}</Text>
        <Text style={styles.matchNote}>
          A new look made from items you uploaded, shown as one clear image.
        </Text>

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
              const pinned = useLookStore.getState().setTodayFromRemix({
                ...look,
                coverUri,
              });
              if (!pinned) return;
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
  actions: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
