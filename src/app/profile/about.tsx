import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { getAppVersion } from '@/lib/version';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const version = getAppVersion();

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="About StyleMuse" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BrandLogo />
        <Text style={styles.body}>
          StyleMuse helps you create polished outfits from the wardrobe you already own —
          matched to your colours, shape, and daily plans.
        </Text>
        <Text style={styles.version}>Version v{version}</Text>
        <Button
          label="Privacy Policy"
          variant="secondary"
          onPress={() => WebBrowser.openBrowserAsync('https://stylemuse.app/privacy')}
        />
        <Button
          label="Terms of Service"
          variant="secondary"
          onPress={() => WebBrowser.openBrowserAsync('https://stylemuse.app/terms')}
        />
        <Button
          label="Contact Support"
          variant="text"
          onPress={() => Linking.openURL('mailto:hello@stylemuse.app')}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    gap: spacing.lg,
    alignItems: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
  },
  version: {
    fontFamily: fonts.bodySemiBold,
    color: colors.textSecondary,
  },
});
