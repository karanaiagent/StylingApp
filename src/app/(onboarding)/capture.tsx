import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { safeBack } from '@/lib/nav';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function CaptureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [busy, setBusy] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const setFaceUri = useOnboardingStore((s) => s.setFaceUri);
  const setStep = useOnboardingStore((s) => s.setStep);

  const setAnalysis = useOnboardingStore((s) => s.setAnalysis);

  const goToReview = async (uri: string) => {
    // Clear prior analysis so a retake cannot show the previous person's palette.
    setAnalysis(null);
    const persisted = (await setFaceUri(uri)) || uri;
    setStep('review');
    router.replace({ pathname: '/(onboarding)/review', params: { uri: persisted } });
  };

  const processUri = async (uri: string, mirror: boolean) => {
    const actions: ImageManipulator.Action[] = [{ resize: { width: 1080 } }];
    if (mirror) actions.push({ flip: ImageManipulator.FlipType.Horizontal });
    const result = await ImageManipulator.manipulateAsync(uri, actions, {
      compress: 0.8,
      format: ImageManipulator.SaveFormat.JPEG,
    });
    await goToReview(result.uri);
  };

  const takePicture = async () => {
    if (busy || !cameraRef.current || !cameraReady) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (!photo?.uri) return;
      await processUri(photo.uri, facing === 'front');
    } catch {
      // Web often throws ERR_CAMERA_NOT_READY if shutter fires too early.
      if (Platform.OS === 'web') {
        await pickGallery();
      }
    } finally {
      setBusy(false);
    }
  };

  const pickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;
    setBusy(true);
    try {
      await processUri(result.assets[0].uri, false);
    } finally {
      setBusy(false);
    }
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.permissionTitle}>Camera permission needed</Text>
        <Pressable style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant access</Text>
        </Pressable>
        <Pressable onPress={() => safeBack('/(onboarding)/skin-intro')}>
          <Text style={styles.link}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        onCameraReady={() => setCameraReady(true)}
      />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          style={styles.iconBtn}
          onPress={() => safeBack('/(onboarding)/skin-intro')}>
          <Ionicons name="close" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.title}>{cameraReady ? 'Capture' : 'Starting…'}</Text>
        <Pressable
          style={styles.iconBtn}
          onPress={() => {
            setCameraReady(false);
            setFacing((f) => (f === 'front' ? 'back' : 'front'));
          }}>
          <Ionicons name="camera-reverse-outline" size={24} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.ovalWrap} pointerEvents="none">
        <View style={styles.oval} />
        <View style={styles.tipPill}>
          <Text style={styles.tipText}>Position your face in the frame</Text>
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable style={styles.sideBtn} onPress={pickGallery}>
          <Ionicons name="images-outline" size={22} color="#fff" />
        </Pressable>
        <Pressable
          style={[styles.shutter, (busy || !cameraReady) && styles.shutterDisabled]}
          onPress={() => {
            void takePicture();
          }}
          disabled={busy || !cameraReady}>
          <View style={styles.shutterInner} />
        </Pressable>
        <Pressable
          style={styles.sideBtn}
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}>
          <Ionicons name="camera-reverse-outline" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.holdSteady}>Hold steady for a clear capture</Text>
      </View>

      {Platform.OS === 'web' ? (
        <View style={styles.webHint}>
          <Text style={styles.webHintText}>
            Web preview: use gallery if camera is unavailable
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  permissionTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    color: colors.textPrimary,
  },
  permissionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  permissionBtnText: {
    fontFamily: fonts.cta,
    color: colors.ctaText,
    fontSize: 16,
  },
  link: {
    fontFamily: fonts.bodySemiBold,
    color: colors.textPrimary,
    textDecorationLine: 'underline',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: '#fff',
  },
  ovalWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oval: {
    width: 260,
    height: 340,
    borderRadius: 170,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#fff',
    backgroundColor: 'transparent',
  },
  tipPill: {
    marginTop: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tipText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: '#fff',
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    flexWrap: 'wrap',
  },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterDisabled: {
    opacity: 0.5,
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
  holdSteady: {
    width: '100%',
    textAlign: 'center',
    marginTop: spacing.md,
    fontFamily: fonts.caption,
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  webHint: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  webHintText: {
    color: '#fff',
    fontSize: 12,
  },
});
