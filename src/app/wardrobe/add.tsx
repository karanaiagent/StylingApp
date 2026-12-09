import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { showAlert } from '@/lib/alert';
import { safeBack } from '@/lib/nav';
import type { PieceCategory } from '@/lib/outfit-analysis';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

const CATEGORY_OPTIONS: { id: PieceCategory; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'dress', label: 'Dress' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'bag', label: 'Bag' },
  { id: 'jewellery', label: 'Jewellery' },
];

function resolveInitialCategory(raw?: string): PieceCategory {
  if (raw === 'bags_shoes' || raw === 'bag') return 'bag';
  if (raw === 'jewellery') return 'jewellery';
  if (raw === 'shoes') return 'shoes';
  if (raw === 'bottom') return 'bottom';
  if (raw === 'dress') return 'dress';
  if (raw === 'outerwear') return 'outerwear';
  return 'top';
}

export default function AddWardrobeItemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string }>();
  const addManualItem = useWardrobeStore((s) => s.addManualItem);
  const initialCategory = useMemo(
    () => resolveInitialCategory(typeof params.category === 'string' ? params.category : undefined),
    [params.category],
  );
  const [category, setCategory] = useState<PieceCategory>(initialCategory);
  const [uri, setUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('Photos', 'Please allow photo library access to choose an item photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showAlert('Camera', 'Please allow camera access to photograph an item.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setUri(result.assets[0].uri);
    }
  };

  const save = async () => {
    if (!uri) {
      showAlert('Add item', 'Choose or take a photo first, then save it to your wardrobe.');
      return;
    }
    setSaving(true);
    try {
      const item = await addManualItem({ uri, category });
      router.replace(`/wardrobe/item/${item.id}` as any);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not save this item. Please try again.';
      showAlert('Add item', message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => safeBack('/(tabs)/wardrobe')}
          style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Add an Item</Text>
        <Text style={styles.subtitle}>
          Photograph one piece on a plain background or pick a photo from your gallery.
        </Text>

        <Text style={styles.section}>Category</Text>
        <View style={styles.chips}>
          {CATEGORY_OPTIONS.map((option) => {
            const active = option.id === category;
            return (
              <Pressable
                key={option.id}
                onPress={() => setCategory(option.id)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>Photo</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose a photo"
          onPress={pickPhoto}
          style={styles.preview}>
          {uri ? (
            <Image source={{ uri }} style={styles.previewImage} contentFit="cover" />
          ) : (
            <View style={styles.previewEmpty}>
              <Ionicons name="image-outline" size={28} color={colors.placeholder} />
              <Text style={styles.previewHint}>Tap to choose a photo</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.pickActions}>
          <Button label="Take Photo" variant="secondary" icon="camera-outline" onPress={takePhoto} />
          <Button
            label="Choose from Gallery"
            variant="secondary"
            icon="image-outline"
            onPress={pickPhoto}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.md },
        ]}>
        <Button
          label="Add to Wardrobe"
          onPress={save}
          disabled={!uri || saving}
          loading={saving}
        />
        {!uri ? (
          <Text style={styles.footerHint}>Select a photo above to enable adding.</Text>
        ) : (
          <Text style={styles.footerHint}>Ready — tap Add to Wardrobe to save this {category}.</Text>
        )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: sizes.headerHit,
    paddingHorizontal: spacing.screen - 8,
  },
  iconBtn: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    marginBottom: spacing.md,
  },
  section: {
    ...typography.fieldTitle,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.ctaText,
  },
  preview: {
    width: '100%',
    maxHeight: 220,
    aspectRatio: 1,
    alignSelf: 'center',
    borderRadius: radii.card,
    backgroundColor: colors.cream,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 180,
  },
  previewHint: {
    ...typography.caption,
  },
  pickActions: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  footerHint: {
    ...typography.caption,
    textAlign: 'center',
  },
});
