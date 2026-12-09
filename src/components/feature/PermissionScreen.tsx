import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { safeBack } from '@/lib/nav';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

type PermissionScreenProps = {
  title: string;
  body: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  illustration: ReactNode;
  children?: ReactNode;
  hideBack?: boolean;
  primaryLoading?: boolean;
  fallbackHref?: string;
};

export function PermissionScreen({
  title,
  body,
  primaryLabel,
  onPrimary,
  secondaryLabel = 'Not now',
  onSecondary,
  illustration,
  children,
  hideBack,
  primaryLoading,
  fallbackHref = '/(auth)/splash',
}: PermissionScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={[styles.blobRight, { top: insets.top + 24 }]} />
      <View style={[styles.blobLeft, { top: insets.top + 180 }]} />

      <View style={[styles.header, { paddingTop: Math.max(insets.top, spacing.sm) }]}>
        {hideBack ? (
          <View style={styles.iconBtn} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => safeBack(fallbackHref)}
            style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
          </Pressable>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.illustrationWrap}>{illustration}</View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        {children}
      </View>

      <View style={styles.footer}>
        <Button label={primaryLabel} onPress={onPrimary} loading={primaryLoading} />
        {onSecondary ? (
          <Button label={secondaryLabel} variant="text" onPress={onSecondary} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  blobRight: {
    position: 'absolute',
    right: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.cream,
    opacity: 0.9,
  },
  blobLeft: {
    position: 'absolute',
    left: -100,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.cream,
    opacity: 0.75,
  },
  header: {
    paddingHorizontal: spacing.screen - 8,
    minHeight: sizes.headerHit,
    justifyContent: 'center',
  },
  iconBtn: {
    width: sizes.headerHit,
    height: sizes.headerHit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  illustrationWrap: {
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 32,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    gap: spacing.sm,
  },
});

export const permissionVisualStyles = StyleSheet.create({
  ring: {
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  photo: {
    width: 148,
    height: 148,
    borderRadius: 74,
  },
  badge: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    bottom: 10,
    right: 10,
  },
  warnBadge: {
    position: 'absolute',
    top: 8,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTile: {
    width: 168,
    height: 168,
    borderRadius: 28,
    backgroundColor: colors.cream,
    padding: 10,
    gap: 6,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  gridCell: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.backgroundMuted,
  },
  previewCard: {
    width: '100%',
    backgroundColor: colors.cream,
    borderRadius: 12,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  previewBody: {
    ...typography.caption,
  },
  stepsCard: {
    width: '100%',
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  stepsTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  stepText: {
    ...typography.body,
  },
});
