import { useMemo, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { ConfirmDeleteSheet } from '@/components/wardrobe/ConfirmDeleteSheet';
import { contentPositionForFocus, type ColorFamily, type PieceCategory } from '@/lib/outfit-analysis';
import { safeBack } from '@/lib/nav';
import {
  CATEGORY_OPTIONS,
  COLOR_HEX,
  COLOR_OPTIONS,
} from '@/lib/wardrobe-items';
import { useToastStore } from '@/stores/toast';
import { useWardrobeStore } from '@/stores/wardrobe';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function WardrobeItemDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = typeof id === 'string' ? id : '';
  const outfits = useWardrobeStore((s) => s.outfits);
  const deletedItemIds = useWardrobeStore((s) => s.deletedItemIds);
  const manualItems = useWardrobeStore((s) => s.manualItems);
  const closetRevision = [
    outfits.length,
    deletedItemIds.join('|'),
    manualItems.map((m) => `${m.id}:${m.label}:${m.category}:${m.color}`).join('|'),
    outfits
      .flatMap((o) => (o.pieces ?? []).map((p) => `${p.id}:${p.label}:${p.category}:${p.color}`))
      .join('|'),
  ].join('::');
  const item = useMemo(() => {
    void closetRevision;
    return useWardrobeStore.getState().getClosetItem(itemId);
  }, [itemId, closetRevision]);
  const updateClosetItem = useWardrobeStore((s) => s.updateClosetItem);
  const deleteItem = useWardrobeStore((s) => s.deleteItem);
  const restoreItem = useWardrobeStore((s) => s.restoreItem);
  const savedLookIds = useWardrobeStore((s) => s.savedLookIds);
  const remixLooks = useWardrobeStore((s) => s.remixLooks);
  const showToast = useToastStore((s) => s.show);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftCategory, setDraftCategory] = useState<PieceCategory>('top');
  const [draftColor, setDraftColor] = useState<ColorFamily>('taupe');

  const savedLooksCount = useMemo(() => {
    if (!item) return 0;
    return remixLooks.filter(
      (look) =>
        savedLookIds.includes(look.id) &&
        look.pieces.some((piece) => piece.id === item.id || piece.outfitId === item.outfitId),
    ).length;
  }, [item, remixLooks, savedLookIds]);

  const startEdit = () => {
    if (!item) return;
    setDraftLabel(item.label);
    setDraftCategory(item.category);
    setDraftColor(item.color);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const saveEdit = () => {
    if (!item) return;
    const label = draftLabel.trim();
    if (!label) {
      showToast('Add a name for this item');
      return;
    }
    updateClosetItem(item.id, {
      label,
      category: draftCategory,
      color: draftColor,
    });
    setEditing(false);
    showToast('Item updated');
  };

  if (!item) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.missing}>Item not found</Text>
        <Button label="Back to Wardrobe" onPress={() => safeBack('/(tabs)/wardrobe')} />
      </View>
    );
  }

  const onDelete = () => {
    setConfirmOpen(false);
    deleteItem(item.id);
    showToast('Item removed from your wardrobe', {
      label: 'Undo',
      onPress: () => restoreItem(item.id),
    });
    router.replace(
      item.group === 'bags_shoes'
        ? ('/wardrobe/bags-shoes' as any)
        : item.group === 'jewellery'
          ? ('/wardrobe/jewellery' as any)
          : ('/wardrobe/apparel' as any),
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => (editing ? cancelEdit() : safeBack('/(tabs)/wardrobe'))}
          style={styles.iconBtn}>
          <Ionicons
            name={editing ? 'close' : 'chevron-back'}
            size={24}
            color={colors.textPrimary}
          />
        </Pressable>
        <Text style={styles.headerTitle}>{editing ? 'Edit Item' : 'Item Details'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Save' : 'Edit'}
          onPress={editing ? saveEdit : startEdit}
          style={styles.iconBtn}>
          <Ionicons
            name={editing ? 'checkmark' : 'pencil-outline'}
            size={22}
            color={colors.textPrimary}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image
            source={{ uri: item.imageUri }}
            style={styles.heroImage}
            contentFit="cover"
            contentPosition={contentPositionForFocus(item.focus)}
            transition={0}
          />
        </View>

        {editing ? (
          <View style={styles.editBlock}>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput
              value={draftLabel}
              onChangeText={setDraftLabel}
              placeholder="e.g. Beige blazer"
              placeholderTextColor={colors.textSecondary}
              style={styles.nameInput}
              autoCapitalize="words"
              maxLength={48}
            />

            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.chips}>
              {CATEGORY_OPTIONS.map((option) => {
                const active = option.id === draftCategory;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setDraftCategory(option.id)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Colour</Text>
            <View style={styles.chips}>
              {COLOR_OPTIONS.map((option) => {
                const active = option.id === draftColor;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setDraftColor(option.id)}
                    style={[styles.colorChip, active && styles.chipActive]}>
                    <View
                      style={[styles.colorDot, { backgroundColor: COLOR_HEX[option.id] }]}
                    />
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Button label="Save changes" onPress={saveEdit} style={styles.saveBtn} />
          </View>
        ) : (
          <>
            <Text style={styles.name}>{item.label}</Text>
            <Text style={styles.description}>{item.description}</Text>

            <View style={styles.rows}>
              <DetailRow label="Category" value={item.categoryPath} />
              <DetailRow
                label="Colour"
                valueNode={
                  <View style={styles.colorValue}>
                    <View
                      style={[
                        styles.swatch,
                        styles.swatchActive,
                        { backgroundColor: COLOR_HEX[item.color] },
                      ]}
                    />
                    <Text style={styles.rowValue}>
                      {COLOR_OPTIONS.find((option) => option.id === item.color)?.label ??
                        item.color}
                    </Text>
                  </View>
                }
              />
              {item.group === 'jewellery' ? (
                <>
                  <DetailRow label="Metal" value={item.metal ?? 'Gold'} />
                  <DetailRow label="Stone" value="None" />
                </>
              ) : (
                <DetailRow label="Material" value={item.material} />
              )}
              <DetailRow label="Occasion" value={item.occasion} />
              <DetailRow label="Added on" value={formatDate(item.addedAt)} />
              <DetailRow
                label="Worn"
                value={`${item.wornCount} time${item.wornCount === 1 ? '' : 's'}`}
              />
              <DetailRow
                label="Last worn"
                value={item.lastWornAt ? formatDate(item.lastWornAt) : 'Not yet'}
                last
              />
            </View>

            <Button
              label="Delete"
              icon="trash-outline"
              onPress={() => setConfirmOpen(true)}
              style={styles.deleteBtn}
            />
          </>
        )}
      </ScrollView>

      <ConfirmDeleteSheet
        visible={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={onDelete}
        savedLooksCount={savedLooksCount}
      />
    </View>
  );
}

function DetailRow({
  label,
  value,
  valueNode,
  last,
}: {
  label: string;
  value?: string;
  valueNode?: ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {valueNode ?? <Text style={styles.rowValue}>{value}</Text>}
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
    alignItems: 'center',
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
  },
  iconBtn: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
  },
  content: {
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  hero: {
    borderRadius: radii.card,
    backgroundColor: '#F4F4F4',
    aspectRatio: 1,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  description: {
    ...typography.body,
  },
  editBlock: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  fieldLabel: {
    ...typography.eyebrow,
    marginTop: spacing.sm,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontFamily: fonts.bodySemiBold,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  colorChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.cream,
  },
  chipText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.textPrimary,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  saveBtn: {
    marginTop: spacing.lg,
  },
  rows: {
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  rowLabel: {
    ...typography.caption,
  },
  rowValue: {
    ...typography.bodyPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  colorValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  deleteBtn: {
    marginTop: spacing.xl,
  },
  missing: {
    ...typography.title,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
});
