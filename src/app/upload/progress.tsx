import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { UploadProgressRing } from '@/components/upload/UploadProgressRing';
import { Button } from '@/components/ui/Button';
import { confirmAction } from '@/lib/alert';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function UploadProgressScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const outfits = useWardrobeStore((s) => s.outfits);
  const removeOutfit = useWardrobeStore((s) => s.removeOutfit);
  const startRemixGeneration = useWardrobeStore((s) => s.startRemixGeneration);
  const uploaded = outfits.length;

  useEffect(() => {
    if (uploaded < FIRST_UPLOAD_TARGET) return;
    void startRemixGeneration();
    router.replace('/upload/complete');
  }, [uploaded, router, startRemixGeneration]);

  const visibleCount = Math.min(FIRST_UPLOAD_TARGET, Math.max(uploaded + 1, 4));
  const slots = Array.from({ length: visibleCount }, (_, i) => outfits[i] ?? null);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/home')}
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
        <Text style={styles.title}>Great, keep going!</Text>
        <Text style={styles.body}>
          Upload {FIRST_UPLOAD_TARGET} individual clothing items to create 25 new looks.
        </Text>

        <View style={styles.ringWrap}>
          <UploadProgressRing uploaded={uploaded} />
        </View>

        <Text style={styles.section}>UPLOADED ITEMS</Text>
        <View style={styles.thumbs}>
          {slots.map((outfit, index) => {
            if (outfit) {
              return (
                <Pressable
                  key={outfit.id}
                  onLongPress={() => {
                    void confirmAction({
                      title: 'Remove photo?',
                      message: 'This outfit will be removed from your progress.',
                      confirmLabel: 'Delete',
                      destructive: true,
                    }).then((ok) => {
                      if (ok) removeOutfit(outfit.id);
                    });
                  }}
                  style={styles.thumb}>
                  <Image source={{ uri: outfit.uri }} style={styles.thumbImage} contentFit="cover" />
                </Pressable>
              );
            }
            const isNext = index === uploaded;
            return (
              <Pressable
                key={`empty-${index}`}
                onPress={() => isNext && router.push('/upload/first')}
                style={[styles.thumb, styles.thumbEmpty, isNext && styles.thumbNext]}>
                {isNext ? <Ionicons name="add" size={22} color={colors.gold} /> : null}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Button label="Add Another Photo" onPress={() => router.push('/upload/first')} />
          <Button
            label="I'll do this later"
            variant="text"
            onPress={() => router.replace('/(tabs)/home')}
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
    gap: spacing.lg,
  },
  title: {
    ...typography.h1,
  },
  body: {
    ...typography.body,
  },
  ringWrap: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  section: {
    ...typography.eyebrow,
  },
  thumbs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radii.button,
    overflow: 'hidden',
    backgroundColor: colors.cream,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.goldMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbNext: {
    borderColor: colors.gold,
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
});
