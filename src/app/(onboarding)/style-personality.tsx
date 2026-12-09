import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { STYLE_PERSONALITIES } from '@/data/mock-style-profile';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing } from '@/theme/tokens';

export default function StylePersonalityScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const styleVibes = useOnboardingStore((s) => s.styleVibes);
  const toggleStyleVibe = useOnboardingStore((s) => s.toggleStyleVibe);
  const setStep = useOnboardingStore((s) => s.setStep);
  const [toast, setToast] = useState<string | null>(null);

  // Explicit sizes — percentage + gap flexWrap often collapses to 0 height on Android/Expo Go.
  const tileWidth = useMemo(() => {
    const horizontalPadding = spacing.screen * 2;
    const gap = spacing.md;
    return Math.floor((windowWidth - horizontalPadding - gap) / 2);
  }, [windowWidth]);
  const tileHeight = Math.round(tileWidth * 1.3);

  return (
    <OnboardingScaffold
      eyebrow="YOUR AESTHETIC"
      title="What's your style personality?"
      subtitle="Choose up to 3 aesthetics that resonate with you."
      primaryLabel="Reveal My Style"
      primaryDisabled={styleVibes.length === 0}
      onPrimary={() => {
        setStep('creating_dna');
        router.push('/(onboarding)/creating-dna');
      }}>
      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <View style={styles.grid}>
        {STYLE_PERSONALITIES.map((item) => {
          const selected = styleVibes.includes(item.id);
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={item.label}
              style={[
                styles.tile,
                { width: tileWidth, height: tileHeight },
                selected && styles.tileSelected,
              ]}
              onPress={() => {
                const result = toggleStyleVibe(item.id);
                if (!result.ok) {
                  setToast(result.reason ?? null);
                  setTimeout(() => setToast(null), 2200);
                }
              }}>
              <Image
                source={item.image}
                style={styles.image}
                contentFit="cover"
                transition={0}
                cachePolicy="memory-disk"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.75)']}
                style={styles.gradient}
              />
              <Text style={styles.label}>{item.label}</Text>
              <View style={[styles.check, selected && styles.checkSelected]}>
                {selected ? (
                  <Ionicons name="checkmark" size={12} color={colors.ctaText} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  tile: {
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.cream,
  },
  tileSelected: {
    borderColor: colors.primary,
  },
  image: {
    ...StyleSheet.absoluteFill,
  },
  gradient: {
    ...StyleSheet.absoluteFill,
  },
  label: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    right: 36,
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: '#fff',
  },
  check: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  toast: {
    backgroundColor: colors.textPrimary,
    borderRadius: 10,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  toastText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ctaText,
  },
});
