import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LookSkeleton } from '@/components/look/LookSkeleton';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { TodayOutfitHero } from '@/components/look/TodayOutfitHero';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { isValidLook } from '@/data/mock-looks';
import { resolveOutfitRenderUri } from '@/lib/wardrobe-image-store';
import { safeBack } from '@/lib/nav';
import { useLookStore } from '@/stores/look';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function AlternateLookScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const alternateLook = useLookStore((s) => s.alternateLook);
  const isGenerating = useLookStore((s) => s.isGenerating);
  const generateLook = useLookStore((s) => s.generateLook);
  const acceptAlternate = useLookStore((s) => s.acceptAlternate);
  const clearError = useLookStore((s) => s.clearError);
  const error = useLookStore((s) => s.error);
  const outfits = useWardrobeStore((s) => s.outfits);
  const showPaywall = error === 'LIMIT';
  const look = isValidLook(alternateLook) ? alternateLook : null;
  const heroUri =
    look?.heroImageUri ||
    (look?.seedId
      ? resolveOutfitRenderUri(
          look.seedId,
          outfits.find((o) => o.id === look.seedId)?.uri,
        )
      : undefined);

  useEffect(() => {
    if (look || isGenerating) return;
    const id = setTimeout(() => {
      void generateLook('alternate');
    }, 0);
    return () => clearTimeout(id);
  }, [generateLook, isGenerating, look]);

  const handleUseInstead = () => {
    acceptAlternate();
    router.replace('/look/today');
  };

  const handleShowAnother = async () => {
    await generateLook('alternate');
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader fallbackHref="/look/today" onBack={() => safeBack('/look/today')} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Alternate Look</Text>
          <Text style={styles.subtitle}>Another outfit from your wardrobe.</Text>
        </View>

        {isGenerating && !look ? (
          <LookSkeleton />
        ) : look && heroUri ? (
          <>
            <TodayOutfitHero
              imageUri={heroUri}
              title={look.title}
              aspectRatio={0.78}
            />
            <View style={styles.advice}>
              <Ionicons name="bulb-outline" size={18} color={colors.gold} />
              <Text style={styles.adviceText}>{look.advice}</Text>
            </View>
            <View style={styles.actions}>
              <Button
                label="Use This Instead"
                loading={isGenerating}
                disabled={isGenerating}
                onPress={handleUseInstead}
              />
              <Pressable
                accessibilityRole="button"
                disabled={isGenerating}
                onPress={handleShowAnother}
                style={styles.showAnother}>
                <Text style={[typography.link, styles.underline]}>Show another</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.subtitle}>No alternate look available right now.</Text>
            <Button label="Back to Today" onPress={() => router.replace('/look/today')} />
          </View>
        )}
      </ScrollView>

      <PaywallSheet visible={showPaywall} onClose={clearError} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  headerCopy: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.body,
  },
  advice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  adviceText: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.md,
    paddingTop: spacing.xl,
  },
  showAnother: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  empty: {
    gap: spacing.lg,
    paddingVertical: spacing.xxxl,
  },
});
