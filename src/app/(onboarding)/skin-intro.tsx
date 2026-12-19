import { useCallback, useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { confirmAction, showAlert } from '@/lib/alert';
import { ensurePermission, getPermissionStatus } from '@/lib/permissions';
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

const TIPS = [
  'Face a window in daylight — no yellow bulbs',
  'No filters or heavy makeup',
  'Keep your face clearly visible in the oval',
];

export default function SkinIntroScreen() {
  const router = useRouter();
  const setStep = useOnboardingStore((s) => s.setStep);
  const setFaceUri = useOnboardingStore((s) => s.setFaceUri);
  const logout = useAuthStore((s) => s.logout);
  const scanMode = useOnboardingStore((s) => s.scanMode);
  const cancelRetake = useOnboardingStore((s) => s.cancelRetake);
  const hasCompletedStyleDna = useOnboardingStore((s) => s.hasCompletedStyleDna());
  const retaking = scanMode === 'retake' || hasCompletedStyleDna;
  const analysis = useOnboardingStore((s) => s.analysis);

  useEffect(() => {
    if (scanMode === 'retake') return;
    if (!analysis?.skin_tone) return;
    if (hasCompletedStyleDna) {
      setStep('done');
      router.replace('/(tabs)/home');
      return;
    }
    setStep('result');
    router.replace('/(onboarding)/result');
  }, [analysis?.skin_tone, hasCompletedStyleDna, router, scanMode, setStep]);

  const leaveSetup = useCallback(() => {
    // Retake from Profile — never wipe body / dress / personality.
    if (retaking) {
      cancelRetake();
      router.replace('/profile/style');
      return;
    }

    void confirmAction({
      title: 'Leave setup?',
      message: 'You can sign back in later to continue setup.',
      confirmLabel: 'Leave',
      cancelLabel: 'Stay',
      destructive: true,
    }).then((ok) => {
      if (!ok) return;
      void logout().finally(() => {
        router.replace('/(auth)/splash');
      });
    });
  }, [cancelRetake, logout, retaking, router]);

  const takePhoto = async () => {
    setStep('capture');
    await ensurePermission('camera', '/(onboarding)/capture');
  };

  const uploadFromGallery = async () => {
    const status = await getPermissionStatus('photos');
    if (status !== 'granted' && status !== 'limited') {
      await ensurePermission('photos', '/(onboarding)/skin-intro');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      // Always upload JPEG @ 1080px — same pipeline as capture.tsx (measureFace needs JPEG).
      const normalized = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1080 } }],
        {
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );
      const persisted = (await setFaceUri(normalized.uri)) || normalized.uri;
      setStep('review');
      router.push({
        pathname: '/(onboarding)/review',
        params: { uri: persisted },
      });
    } catch {
      showAlert('Photo', 'Could not prepare that image. Please try another photo.');
    }
  };

  return (
    <OnboardingScaffold
      eyebrow="SKIN TONE ANALYSIS"
      title={retaking ? 'Retake your skin scan' : "Let's find your best colors"}
      subtitle={
        retaking
          ? 'Only your skin analysis and colour palette will update. Your style preferences stay as they are.'
          : 'Take a clear photo so we can analyze your skin tone and create your personalized palette.'
      }
      primaryLabel="Take Photo"
      primaryIcon="camera-outline"
      onPrimary={takePhoto}
      onBack={leaveSetup}
      secondary={
        <Pressable style={styles.secondary} onPress={uploadFromGallery}>
          <Ionicons name="image-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.secondaryLabel}>Upload from Gallery</Text>
        </Pressable>
      }>
      <View style={styles.heroCard}>
        {/* Natural, bare-faced portrait in even light; the colour swatches are part of the image. */}
        <Image
          source={require('@/assets/images/skin-intro-natural.png')}
          style={styles.heroImage}
          resizeMode="cover"
        />
      </View>

      <View style={styles.tipsCard}>
        <Text style={styles.tipsEyebrow}>FOR BEST RESULTS</Text>
        {TIPS.map((tip) => (
          <View key={tip} style={styles.tipRow}>
            <View style={styles.tipDot} />
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radii.photo,
    overflow: 'hidden',
    aspectRatio: 512 / 370,
    backgroundColor: '#EADFD3',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  tipsCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  tipsEyebrow: {
    ...typography.eyebrow,
    color: colors.textSecondary,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
    marginTop: 6,
  },
  tipText: {
    ...typography.bodyPrimary,
    flex: 1,
  },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  secondaryLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
  },
});
