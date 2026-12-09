import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OccasionOptionRow } from '@/components/look/OccasionOptionRow';
import { PaywallSheet } from '@/components/look/PaywallSheet';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { OCCASION_OPTIONS } from '@/data/mock-looks';
import { safeBack } from '@/lib/nav';
import { useLookStore } from '@/stores/look';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function ChangeOccasionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const generateLook = useLookStore((s) => s.generateLook);
  const isGenerating = useLookStore((s) => s.isGenerating);
  const clearError = useLookStore((s) => s.clearError);

  const [selectedId, setSelectedId] = useState<string | null>('job_interview');
  const [otherText, setOtherText] = useState('');
  const error = useLookStore((s) => s.error);
  const showPaywall = error === 'LIMIT';

  const selected = useMemo(
    () => OCCASION_OPTIONS.find((o) => o.id === selectedId) ?? null,
    [selectedId],
  );

  const occasionLabel =
    selectedId === 'other'
      ? otherText.trim()
      : selected?.label ?? '';

  const canSubmit =
    Boolean(selectedId) &&
    (selectedId !== 'other' || otherText.trim().length >= 2) &&
    !isGenerating;

  const handleGenerate = async () => {
    if (!canSubmit || !selectedId) return;
    const result = await generateLook('occasion', {
      occasion: occasionLabel || selected?.label || selectedId,
    });
    if (!result.ok) return;
    router.replace({
      pathname: '/look/today',
      params: { lookId: result.look.id },
    });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader fallbackHref="/look/today" onBack={() => safeBack('/look/today')} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Change the Occasion</Text>
          <Text style={styles.subtitle}>
            We&apos;ll pick the best matching outfit from photos you already uploaded — not a random
            look.
          </Text>
        </View>

        <View style={styles.list}>
          {OCCASION_OPTIONS.map((option) => (
            <OccasionOptionRow
              key={option.id}
              option={option}
              selected={selectedId === option.id}
              onPress={() => setSelectedId(option.id)}
            />
          ))}
        </View>

        {selectedId === 'other' ? (
          <TextInput
            value={otherText}
            onChangeText={setOtherText}
            placeholder="Describe the occasion"
            placeholderTextColor={colors.placeholder}
            style={styles.otherInput}
            autoCapitalize="sentences"
            returnKeyType="done"
          />
        ) : null}

        <View style={styles.cta}>
          <Button
            label="Show matching outfit"
            loading={isGenerating}
            disabled={!canSubmit}
            onPress={handleGenerate}
          />
        </View>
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
  list: {
    gap: spacing.md,
  },
  otherInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    ...typography.bodyPrimary,
  },
  cta: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
  },
});
