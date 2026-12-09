import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Asset } from 'expo-asset';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { PolaroidStack } from '@/components/upload/PolaroidStack';
import { Button } from '@/components/ui/Button';
import { OUTFIT_SAMPLE_PHOTOS } from '@/data/mock-remix-looks';
import { showAlert } from '@/lib/alert';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { safeBack } from '@/lib/nav';
import { getPermissionStatus, ensurePermission } from '@/lib/permissions';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, spacing, typography } from '@/theme/tokens';

async function resolveDemoOutfitUri(
  source: (typeof OUTFIT_SAMPLE_PHOTOS)[number],
): Promise<string | null> {
  try {
    if (typeof source === 'string') return source;
    if (source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string') {
      return source.uri;
    }
    if (typeof source !== 'number') return null;

    const asset = Asset.fromModule(source);
    await asset.downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    return uri || null;
  } catch {
    return null;
  }
}

export default function AddOutfitPhotoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const remaining = useWardrobeStore((s) => s.remainingUploads());
  const addOutfit = useWardrobeStore((s) => s.addOutfit);
  const startRemixGeneration = useWardrobeStore((s) => s.startRemixGeneration);
  const [demoLoading, setDemoLoading] = useState(false);

  const fillDemoOutfits = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      const need = useWardrobeStore.getState().remainingUploads();
      let added = 0;
      for (let i = 0; i < need; i += 1) {
        const source = OUTFIT_SAMPLE_PHOTOS[i % OUTFIT_SAMPLE_PHOTOS.length]!;
        const uri = await resolveDemoOutfitUri(source);
        if (!uri) continue;
        await addOutfit(uri);
        added += 1;
      }

      if (added === 0) {
        showAlert('Demo outfits', 'Could not load demo outfit photos. Please try again.');
        return;
      }

      void startRemixGeneration();
      router.replace('/upload/complete');
    } catch (error) {
      showAlert(
        'Demo outfits',
        error instanceof Error ? error.message : 'Something went wrong filling demo outfits.',
      );
    } finally {
      setDemoLoading(false);
    }
  };

  const openGallery = async () => {
    const status = await getPermissionStatus('photos');
    if (status !== 'granted' && status !== 'limited') {
      await ensurePermission('photos', '/upload/first');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, remaining),
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) return;

    const uris = result.assets.map((a) => a.uri).filter(Boolean);
    if (!uris.length) return;

    const first = uris[0]!;
    const queue = JSON.stringify(uris);

    // Multi-select from gallery → skip preview, start adding immediately.
    // Single select still uses preview (retake / confirm). Camera always uses preview.
    if (uris.length > 1) {
      router.replace({
        pathname: '/upload/adding',
        params: {
          uri: first,
          flow: 'first',
          queue,
        },
      });
      return;
    }

    router.push({
      pathname: '/upload/preview',
      params: {
        uri: first,
        flow: 'first',
        queue,
      },
    });
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.bottomCta }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={() => safeBack('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={10}
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Add Your Outfit Photo</Text>
        <Text style={styles.body}>
          Take a new photo or upload from your gallery. Aim for clear, full outfit photos in good
          lighting. {remaining} of {FIRST_UPLOAD_TARGET} left.
        </Text>

        <PolaroidStack sources={OUTFIT_SAMPLE_PHOTOS.slice(0, 3)} />

        <View style={styles.actions}>
          <Button
            label="Take Photo"
            icon="camera-outline"
            onPress={() => {
              void ensurePermission('camera', '/upload/camera?flow=first');
            }}
          />
          <Button
            label="Upload from Gallery"
            variant="secondary"
            icon="image-outline"
            onPress={openGallery}
          />
          {remaining > 0 ? (
            <Button
              label="Fill with demo outfits"
              variant="text"
              loading={demoLoading}
              disabled={demoLoading}
              onPress={() => {
                void fillDemoOutfits();
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 44,
    alignItems: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: spacing.xl,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.h1,
  },
  body: {
    ...typography.body,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.md,
  },
});
