import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { safeBack } from '@/lib/nav';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function ReviewPhotoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ uri?: string }>();
  const storedUri = useOnboardingStore((s) => s.faceDisplayUri());
  const setStep = useOnboardingStore((s) => s.setStep);
  const uri = params.uri || storedUri || '';

  return (
    <OnboardingScaffold
      title="Review Photo"
      primaryLabel="Use This Photo"
      onPrimary={() => {
        setStep('analyzing');
        // Include a scan token so analyzing always remounts/re-runs for this photo.
        router.replace({
          pathname: '/(onboarding)/analyzing',
          params: { uri, scan: String(Date.now()) },
        });
      }}
      secondary={
        <Pressable
          style={styles.retake}
          onPress={() => safeBack('/(onboarding)/capture')}>
          <Ionicons name="camera-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.retakeLabel}>Retake</Text>
        </Pressable>
      }>
      <View style={styles.photoWrap}>
        {uri ? (
          <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={[styles.photo, styles.placeholder]} />
        )}
        <View style={styles.pill}>
          <Ionicons name="sparkles" size={12} color={colors.ctaText} />
          <Text style={styles.pillText}>Looks good!</Text>
        </View>
      </View>

      <View style={styles.note}>
        <Ionicons name="sparkles-outline" size={16} color={colors.gold} />
        <Text style={styles.noteText}>
          This photo will be used to analyze your skin tone.
        </Text>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  photoWrap: {
    borderRadius: radii.photo,
    overflow: 'hidden',
    height: 420,
    backgroundColor: colors.cream,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    backgroundColor: colors.cream,
  },
  pill: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 16,
    left: '50%',
    transform: [{ translateX: -60 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(39,36,33,0.85)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  pillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.ctaText,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  noteText: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  retake: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  retakeLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
  },
});
