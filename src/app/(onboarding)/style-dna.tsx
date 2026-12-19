import { useEffect } from 'react';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { StyleDnaCard } from '@/components/feature/StyleDnaCard';
import { BODY_SHAPES } from '@/data/mock-style-profile';
import { safeBack } from '@/lib/nav';
import { useOnboardingStore } from '@/stores/onboarding';

export default function StyleDnaScreen() {
  const router = useRouter();
  const analysis = useOnboardingStore((s) => s.analysis);
  const bodyShape = useOnboardingStore((s) => s.bodyShape);
  const styleArchetype = useOnboardingStore((s) => s.styleArchetype);
  const setStep = useOnboardingStore((s) => s.setStep);

  useEffect(() => {
    if (!analysis) {
      router.replace('/(onboarding)/skin-intro');
    }
  }, [analysis, router]);

  if (!analysis) return null;

  const shapeLabel =
    BODY_SHAPES.find((s) => s.id === bodyShape)?.label ?? 'Not set';

  const metalImage =
    analysis.best_metal.name.includes('Rose')
      ? require('@/assets/images/metals/rose-gold.jpg')
      : analysis.best_metal.name.includes('Silver') ||
          analysis.best_metal.name.includes('White')
        ? require('@/assets/images/metals/silver.jpg')
        : require('@/assets/images/metals/yellow-gold.jpg');

  return (
    <OnboardingScaffold
      eyebrow="AI CLOTHING ENGINE"
      title="Your Style DNA"
      subtitle="A personalized snapshot of what makes your style uniquely yours."
      primaryLabel="Start Styling Me"
      backFallback="/(onboarding)/style-personality"
      onBack={() => {
        setStep('style_personality');
        safeBack('/(onboarding)/style-personality');
      }}
      onPrimary={() => {
        setStep('done');
        router.replace('/permissions/notifications?next=/(tabs)/home');
      }}>
      <StyleDnaCard
        rows={[
          {
            label: 'Skin Tone',
            value: analysis.skin_tone,
            swatch: analysis.undertone_hex,
          },
          {
            label: 'Undertone',
            value: analysis.undertone_label,
            swatch: analysis.undertone_hex,
          },
          {
            label: 'Seasonal Palette',
            value: analysis.season_detail,
            swatch: analysis.best_colors[0]?.hex,
            dots: analysis.best_colors.slice(0, 6).map((c) => c.hex),
          },
          {
            label: 'Body Shape',
            value: shapeLabel,
            swatch: colorsFallback(),
          },
          {
            label: 'Style Archetype',
            value: styleArchetype ?? 'Classic with Romantic accents',
            swatch: '#6F6259',
          },
          {
            label: 'Recommended Metal',
            value: analysis.best_metal.name,
            image: metalImage,
          },
        ]}
        stones={analysis.stone_matches}
      />
    </OnboardingScaffold>
  );
}

function colorsFallback() {
  return '#DDD5CD';
}
