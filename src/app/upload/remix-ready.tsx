import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { REMIX_LOOK_COUNT } from '@/lib/constants';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

export default function RemixReadyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.bottomCta }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/home')}
          style={styles.iconBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.gift}>
          <Ionicons name="gift" size={40} color={colors.gold} />
        </View>
        <Text style={styles.eyebrow}>REMIX COMPLETE</Text>
        <Text style={styles.title}>{REMIX_LOOK_COUNT} New Looks Ready</Text>
        <Text style={styles.body}>
          We&apos;ve created {REMIX_LOOK_COUNT} fresh new outfit combinations using your verified
          style DNA and closet items.
        </Text>
      </View>

      <Button
        label="See My Looks"
        onPress={() =>
          router.replace({
            pathname: '/(tabs)/looks',
            params: { fromRemix: '1' },
          })
        }
      />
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
    alignItems: 'flex-end',
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  gift: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 32,
    lineHeight: 38,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    maxWidth: 320,
  },
});
