import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors, spacing, typography } from '@/theme/tokens';

type OnboardingScaffoldProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  primaryLabel?: string;
  onPrimary?: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  primaryIcon?: React.ComponentProps<typeof Button>['icon'];
  secondary?: ReactNode;
  onBack?: () => void;
  hideBack?: boolean;
  scroll?: boolean;
  footerNote?: ReactNode;
  backFallback?: string;
};

export function OnboardingScaffold({
  eyebrow,
  title,
  subtitle,
  children,
  primaryLabel,
  onPrimary,
  primaryDisabled,
  primaryLoading,
  primaryIcon,
  secondary,
  onBack,
  hideBack,
  scroll = true,
  footerNote,
  backFallback = '/(onboarding)/skin-intro',
}: OnboardingScaffoldProps) {
  const insets = useSafeAreaInsets();

  const body = (
    <>
      <View style={styles.headerCopy}>
        {eyebrow ? <Text style={typography.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.content}>{children}</View>
    </>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader onBack={onBack} hideBack={hideBack} fallbackHref={backFallback} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {body}
          </ScrollView>
        ) : (
          <View style={styles.scrollContent}>{body}</View>
        )}

        {(primaryLabel || secondary || footerNote) && (
          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.bottomCta }]}>
            {footerNote}
            {primaryLabel && onPrimary ? (
              <Button
                label={primaryLabel}
                onPress={onPrimary}
                disabled={primaryDisabled}
                loading={primaryLoading}
                icon={primaryIcon}
              />
            ) : null}
            {secondary}
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
    paddingBottom: spacing.lg,
  },
  headerCopy: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    includeFontPadding: false,
  },
  subtitle: {
    ...typography.body,
    includeFontPadding: false,
  },
  content: {
    gap: spacing.lg,
    flexGrow: 1,
    overflow: 'visible',
  },
  footer: {
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    paddingTop: spacing.lg,
    backgroundColor: colors.background,
    overflow: 'visible',
  },
});
