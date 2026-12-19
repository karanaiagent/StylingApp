import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { confirmAction } from '@/lib/alert';
import { FIRST_UPLOAD_TARGET } from '@/lib/constants';
import { localDateKey } from '@/data/mock-looks';
import { safeBack } from '@/lib/nav';
import { ensurePermission, getPermissionStatus } from '@/lib/permissions';
import { useJournalStore } from '@/stores/journal';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function DailyUploadScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ uri?: string }>();
  const paramUri = typeof params.uri === 'string' ? params.uri : null;
  const wardrobeReady = useWardrobeStore((s) => s.isWardrobeReady());
  const uploadedCount = useWardrobeStore((s) => s.uploadedCount());
  const existingToday = useJournalStore((s) => s.getLogByDate(localDateKey()));
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const uri = cleared ? pickedUri : (pickedUri ?? paramUri);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (uploadedCount < FIRST_UPLOAD_TARGET || !wardrobeReady) {
      router.replace('/upload/first');
    }
  }, [router, uploadedCount, wardrobeReady]);

  const pickGallery = async () => {
    const status = await getPermissionStatus('photos');
    if (status !== 'granted' && status !== 'limited') {
      await ensurePermission('photos', '/upload/daily');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setCleared(false);
      setPickedUri(result.assets[0].uri);
    }
  };

  const goAnalyze = () => {
    if (!uri) return;
    setUploading(true);
    router.replace({
      pathname: '/upload/analyzing',
      params: { uri },
    });
  };

  const handleUpload = () => {
    if (!uri || uploading) return;

    if (existingToday) {
      void confirmAction({
        title: 'Replace today’s outfit?',
        message: 'You already logged an outfit today. Continue to replace it?',
        confirmLabel: 'Replace',
        destructive: true,
      }).then((ok) => {
        if (ok) goAnalyze();
      });
      return;
    }

    goAnalyze();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Add Today&apos;s Outfit</Text>
        <Text style={styles.subtitle}>
          Capture what you wore today to build your style story.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void pickGallery();
          }}
          style={[styles.dropzone, uri ? styles.dropzoneFilled : null]}>
          {uri ? (
            <>
              <Image source={{ uri }} style={styles.preview} contentFit="cover" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear photo"
                onPress={() => {
                  setCleared(true);
                  setPickedUri(null);
                }}
                style={styles.clear}>
                <Ionicons name="close" size={16} color={colors.ctaText} />
              </Pressable>
            </>
          ) : (
            <View style={styles.emptyInner}>
              <Ionicons name="image-outline" size={36} color={colors.placeholder} />
            </View>
          )}
        </Pressable>

        <Text style={styles.hint}>Full body is best for accurate style analysis.</Text>

        <View style={styles.secondaryRow}>
          <Button
            label="Camera"
            variant="secondary"
            icon="camera-outline"
            style={styles.halfBtn}
            onPress={() => {
              void ensurePermission('camera', '/upload/camera?flow=daily');
            }}
          />
          <Button
            label="Photo Library"
            variant="secondary"
            icon="images-outline"
            style={styles.halfBtn}
            onPress={() => void pickGallery()}
          />
        </View>

        {existingToday ? (
          <Text style={styles.replaceNote}>
            You already logged today. Uploading again will replace it.
          </Text>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.cta,
          { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.lg },
        ]}>
        <Button
          label={existingToday ? 'Replace & Continue' : 'Upload Photo'}
          disabled={!uri}
          loading={uploading}
          onPress={handleUpload}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  dropzone: {
    width: '100%',
    height: 280,
    borderRadius: radii.photo,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.backgroundMuted,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropzoneFilled: {
    borderStyle: 'solid',
    borderColor: colors.border,
  },
  emptyInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  clear: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(39,36,33,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  halfBtn: {
    flex: 1,
  },
  replaceNote: {
    ...typography.caption,
    color: colors.gold,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  cta: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    backgroundColor: colors.background,
  },
});
