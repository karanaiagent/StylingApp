import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { LookGridCard } from '@/components/looks/LookGridCard';
import { REMIX_LOOK_COUNT } from '@/lib/constants';
import { savedHref, type SavedLookSnapshot } from '@/lib/saved-looks';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, spacing, typography } from '@/theme/tokens';

export default function SavedLooksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const getSavedLooks = useWardrobeStore((s) => s.getSavedLooks);
  const savedLookIds = useWardrobeStore((s) => s.savedLookIds);
  const savedSnapshots = useWardrobeStore((s) => s.savedSnapshots);
  const remixLooks = useWardrobeStore((s) => s.remixLooks);
  const toggleSaveLook = useWardrobeStore((s) => s.toggleSaveLook);
  const [toast, setToast] = useState<string | null>(null);
  const [lastRemoved, setLastRemoved] = useState<string | null>(null);
  const [lastRemovedSnap, setLastRemovedSnap] = useState<SavedLookSnapshot | undefined>();

  const savedLooks = useMemo(() => {
    void savedLookIds;
    void remixLooks;
    void savedSnapshots;
    return getSavedLooks();
  }, [getSavedLooks, remixLooks, savedLookIds, savedSnapshots]);
  // savedLookIds is intentional — getSavedLooks reads it from the store.

  const handleUnsave = (lookId: string) => {
    setLastRemovedSnap(savedSnapshots[lookId]);
    toggleSaveLook(lookId);
    setLastRemoved(lookId);
    setToast('Removed from favorites');
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    toggleSaveLook(lastRemoved, lastRemovedSnap);
    setLastRemoved(null);
    setLastRemovedSnap(undefined);
    setToast(null);
  };

  const openSaved = (lookId: string) => {
    const snap = savedSnapshots[lookId];
    const target = savedHref(lookId, snap?.kind, snap?.logId);
    if ('params' in target) {
      router.push(target);
      return;
    }
    router.push(target.pathname);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Saved Looks</Text>
        <View style={styles.iconBtn} />
      </View>

      <Text style={styles.eyebrow}>YOUR COLLECTION</Text>
      <Text style={styles.title}>
        Your Favorites ({savedLooks.length}
        {savedLooks.length <= REMIX_LOOK_COUNT ? ` of ${REMIX_LOOK_COUNT}` : ''})
      </Text>
      <Text style={styles.body}>
        One favorites list — hearts from Looks, Today, and Journal all land here.
      </Text>

      {savedLooks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            No saved looks yet. Tap the heart on any look to save it.
          </Text>
        </View>
      ) : (
        <FlatList
          data={savedLooks}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <LookGridCard
              look={item}
              saved
              onToggleSave={() => handleUnsave(item.id)}
              onPress={() => openSaved(item.id)}
            />
          )}
        />
      )}

      {toast ? (
        <View style={[styles.toast, { bottom: insets.bottom + spacing.lg }]}>
          <Text style={styles.toastText}>{toast}</Text>
          <Pressable onPress={handleUndo}>
            <Text style={styles.undo}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.bodyPrimary,
    fontFamily: typography.link.fontFamily,
  },
  eyebrow: {
    ...typography.eyebrow,
    marginTop: spacing.lg,
  },
  title: {
    ...typography.h1,
    marginTop: spacing.sm,
  },
  body: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  row: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  empty: {
    marginTop: spacing.xxxl,
  },
  emptyText: {
    ...typography.body,
  },
  toast: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    backgroundColor: colors.textPrimary,
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toastText: {
    ...typography.caption,
    color: colors.ctaText,
  },
  undo: {
    ...typography.link,
    color: colors.gold,
  },
});
