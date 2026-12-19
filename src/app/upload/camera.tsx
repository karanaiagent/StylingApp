import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { showAlert, showAlertWithAction } from '@/lib/alert';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function OutfitCameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ flow?: string }>();
  const flow = params.flow === 'daily' ? 'daily' : 'first';
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [mode, setMode] = useState<'photo' | 'portrait'>('photo');
  const [capturing, setCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const closeTo = flow === 'first' ? '/upload/first' : '/upload/daily';
  const galleryTo = flow === 'daily' ? '/upload/daily' : '/upload/first';

  if (!permission) {
    return <View style={styles.screen} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionBody}>
          StyleMuse needs your camera to capture clothing photos for your wardrobe.
        </Text>
        <Button label="Allow Camera" onPress={requestPermission} />
        <Button label="Not now" variant="text" onPress={() => router.replace(closeTo as any)} />
      </View>
    );
  }

  const capture = async () => {
    if (!cameraRef.current || capturing || !cameraReady) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (!photo?.uri) return;
      router.replace({
        pathname: '/upload/preview',
        params: { uri: photo.uri, flow },
      });
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'ERR_CAMERA_NOT_READY' || Platform.OS === 'web') {
        showAlertWithAction({
          title: 'Camera not ready',
          message:
            Platform.OS === 'web'
              ? 'Browser camera needs a moment (or use Photo Library instead).'
              : 'Wait a second for the preview, then try again.',
          actionLabel: 'Use library',
          cancelLabel: 'OK',
          onAction: () => router.replace(galleryTo as any),
        });
        return;
      }
      showAlert('Couldn’t capture', 'Please try again.');
    } finally {
      setCapturing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        onCameraReady={() => setCameraReady(true)}
        onMountError={() => {
          setCameraReady(false);
          showAlertWithAction({
            title: 'Camera unavailable',
            message: 'Use Photo Library instead, or try again on a device.',
            actionLabel: 'Use library',
            onAction: () => router.replace(galleryTo as any),
          });
        }}
      />
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>
            {cameraReady
              ? flow === 'daily'
                ? 'Position your full outfit inside the frame'
                : 'Fit one clothing item inside the frame'
              : 'Starting camera…'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close camera"
          onPress={() => router.replace(closeTo as any)}
          style={styles.close}>
          <Ionicons name="close" size={22} color={colors.ctaText} />
        </Pressable>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.modeRow}>
          <Pressable onPress={() => setMode('photo')}>
            <Text style={[styles.mode, mode === 'photo' && styles.modeActive]}>PHOTO</Text>
          </Pressable>
          <Pressable onPress={() => setMode('portrait')}>
            <Text style={[styles.mode, mode === 'portrait' && styles.modeActive]}>PORTRAIT</Text>
          </Pressable>
        </View>
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(galleryTo as any)}
            style={styles.sideBtn}>
            <Ionicons name="images-outline" size={22} color={colors.ctaText} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Shutter"
            disabled={capturing || !cameraReady}
            onPress={() => {
              void capture();
            }}
            style={[styles.shutterOuter, (!cameraReady || capturing) && styles.shutterDisabled]}>
            <View style={styles.shutterInner} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flip camera"
            onPress={() => {
              setCameraReady(false);
              setFacing((f) => (f === 'back' ? 'front' : 'back'));
            }}
            style={styles.sideBtn}>
            <Ionicons name="camera-reverse-outline" size={22} color={colors.ctaText} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
    gap: spacing.lg,
  },
  permissionTitle: {
    ...typography.h2,
  },
  permissionBody: {
    ...typography.body,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.screen,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pill: {
    flex: 1,
    backgroundColor: 'rgba(39,36,33,0.55)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  pillText: {
    ...typography.caption,
    color: colors.ctaText,
    textAlign: 'center',
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(39,36,33,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.lg,
    paddingHorizontal: spacing.screen,
  },
  modeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  mode: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1,
  },
  modeActive: {
    color: colors.ctaText,
    fontFamily: typography.link.fontFamily,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(39,36,33,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: colors.ctaText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterDisabled: {
    opacity: 0.45,
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.ctaText,
  },
});
