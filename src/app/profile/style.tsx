import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import {
  BODY_SHAPES,
  DRESS_CODES,
  MOCK_SKIN_ANALYSIS,
  STYLE_PERSONALITIES,
} from '@/data/mock-style-profile';
import { useLookStore } from '@/stores/look';
import { useOnboardingStore } from '@/stores/onboarding';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function StylePreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styleVibes = useOnboardingStore((s) => s.styleVibes);
  const bodyShape = useOnboardingStore((s) => s.bodyShape);
  const dressCodes = useOnboardingStore((s) => s.dressCodes);
  const favoriteColorHexes = useOnboardingStore((s) => s.favoriteColorHexes);
  const analysis = useOnboardingStore((s) => s.analysis);
  const setStyleVibes = useOnboardingStore((s) => s.setStyleVibes);
  const setBodyShape = useOnboardingStore((s) => s.setBodyShape);
  const setDressCodes = useOnboardingStore((s) => s.setDressCodes);
  const toggleFavoriteColor = useOnboardingStore((s) => s.toggleFavoriteColor);

  const [vibes, setVibes] = useState(styleVibes);
  const [shape, setShape] = useState(bodyShape);
  const [codes, setCodes] = useState(dressCodes);
  const [favorites, setFavorites] = useState(favoriteColorHexes);

  const palette = useMemo(
    () => (analysis ?? MOCK_SKIN_ANALYSIS).best_colors.slice(0, 6),
    [analysis],
  );

  const toggleVibe = (id: string) => {
    setVibes((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  };

  const toggleCode = (id: string) => {
    setCodes((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      if (current.length >= 2) return current;
      return [...current, id];
    });
  };

  const toggleFav = (hex: string) => {
    setFavorites((current) => {
      if (current.includes(hex)) return current.filter((h) => h !== hex);
      return [...current, hex].slice(0, 6);
    });
  };

  const save = () => {
    setStyleVibes(vibes);
    if (shape) setBodyShape(shape);
    setDressCodes(codes);
    // Sync favorites one by one against store
    const storeFavs = useOnboardingStore.getState().favoriteColorHexes;
    storeFavs.forEach((hex) => {
      if (!favorites.includes(hex)) toggleFavoriteColor(hex);
    });
    favorites.forEach((hex) => {
      if (!useOnboardingStore.getState().favoriteColorHexes.includes(hex)) {
        toggleFavoriteColor(hex);
      }
    });
    // Invalidate Today + rebuild Looks so prefs visibly change outfits.
    useLookStore.setState({ todayLook: null, alternateLook: null });
    void useWardrobeStore.getState().rebuildRemixLooks();
    router.back();
  };

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Style Preferences" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.section}>Style Vibe</Text>
        <View style={styles.chips}>
          {STYLE_PERSONALITIES.map((item) => {
            const active = vibes.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleVibe(item.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rule} />
        <Text style={styles.section}>Body Shape</Text>
        <View style={styles.chips}>
          {BODY_SHAPES.map((item) => {
            const active = shape === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setShape(item.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rule} />
        <Text style={styles.section}>Color Palette</Text>
        <View style={styles.swatches}>
          {palette.map((swatch) => {
            const active = favorites.includes(swatch.hex);
            return (
              <Pressable
                key={swatch.hex}
                onPress={() => toggleFav(swatch.hex)}
                style={[
                  styles.swatch,
                  { backgroundColor: swatch.hex },
                  active && styles.swatchActive,
                ]}
              />
            );
          })}
        </View>

        <View style={styles.rule} />
        <Text style={styles.section}>Dress code</Text>
        <View style={styles.chips}>
          {DRESS_CODES.map((item) => {
            const active = codes.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleCode(item.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.title}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            useOnboardingStore.getState().startRetake();
            router.push('/(onboarding)/skin-intro' as any);
          }}>
          <Text style={styles.retake}>Retake skin scan</Text>
        </Pressable>

        <Button label="Save Preferences" onPress={save} style={{ marginTop: spacing.xl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  section: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.textPrimary,
    borderColor: colors.textPrimary,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: { color: colors.ctaText },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
    marginVertical: spacing.sm,
  },
  swatches: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  retake: {
    ...typography.link,
    marginTop: spacing.md,
    textDecorationLine: 'underline',
  },
});
