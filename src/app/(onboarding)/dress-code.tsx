import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { OptionCard } from '@/components/onboarding/OptionCard';
import { DRESS_CODES } from '@/data/mock-style-profile';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function DressCodeScreen() {
  const router = useRouter();
  const dressCodes = useOnboardingStore((s) => s.dressCodes);
  const toggleDressCode = useOnboardingStore((s) => s.toggleDressCode);
  const setStep = useOnboardingStore((s) => s.setStep);
  const [toast, setToast] = useState<string | null>(null);

  return (
    <OnboardingScaffold
      eyebrow="DAILY LIFESTYLE"
      title="What's your dress code?"
      subtitle="This helps us recommend outfits that fit your daily lifestyle."
      primaryLabel="Continue"
      primaryDisabled={dressCodes.length === 0}
      onPrimary={() => {
        setStep('style_personality');
        router.push('/(onboarding)/style-personality');
      }}>
      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {DRESS_CODES.map((item) => (
        <OptionCard
          key={item.id}
          title={item.title}
          description={item.description}
          icon={item.icon}
          selected={dressCodes.includes(item.id)}
          onPress={() => {
            const result = toggleDressCode(item.id);
            if (!result.ok) {
              setToast(result.reason ?? null);
              setTimeout(() => setToast(null), 2200);
            }
          }}
        />
      ))}
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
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
