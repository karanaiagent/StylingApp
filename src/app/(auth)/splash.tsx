import { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/auth';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

const HERO = require('@/assets/images/splash-hero.jpg');
const IMG_RATIO = 1200 / 800;
const SUBJECT_X = 0.58; // horizontal centre of the model within the photo

export default function SplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const { width: winW, height: winH } = useWindowDimensions();
  const width = winW;
  const heroH = Math.min(winH * 0.58, 620);
  // Scale the photo to cover the full width (and at least the hero height).
  const imgW = Math.max(heroH * IMG_RATIO, width);
  const imgH = imgW / IMG_RATIO;
  // Keep the model centred, without ever exposing an empty edge.
  const imgLeft = Math.min(0, Math.max(width - imgW, width / 2 - imgW * SUBJECT_X));

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => sub.remove();
  }, []);

  if (hasHydrated && isLoggedIn) {
    return <Redirect href="/" />;
  }

  return (
    <View style={styles.outer}>
    <View style={[styles.screen, { width }]}>
      <View style={[styles.hero, { height: heroH }]}>
        {/* Landscape photo scaled to the hero height and positioned so the model stays centred. */}
        <Image
          source={HERO}
          resizeMode="cover"
          style={{
            position: 'absolute',
            top: 0,
            height: imgH,
            width: imgW,
            left: imgLeft,
          }}
        />
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.7)', '#FFFFFF']}
          locations={[0.6, 0.88, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <Animated.View
        entering={FadeIn.duration(400)}
        style={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.bottomCta, paddingTop: insets.top },
        ]}>
        <View style={styles.copy}>
          <BrandLogo size="lg" style={styles.logo} />
          <Text style={styles.tagline}>Smarter styling. Less time deciding.</Text>
          <Text style={styles.heading}>Your personal styling{'\n'}companion</Text>
        </View>

        <View style={styles.actions}>
          <Button label="Get Started" onPress={() => router.push('/(auth)/sign-up')} />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/(auth)/login')}
            style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account? </Text>
            <Text style={styles.loginLink}>Log in</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    alignSelf: 'center',
    backgroundColor: colors.background,
  },
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    backgroundColor: '#E4E6E1',
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.screen,
    gap: spacing.xxxl,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  logo: {
    marginBottom: spacing.xs,
  },
  tagline: {
    ...typography.caption,
    textAlign: 'center',
  },
  heading: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  actions: {
    gap: spacing.lg,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: spacing.sm,
  },
  loginPrompt: {
    ...typography.body,
  },
  loginLink: {
    ...typography.link,
    textDecorationLine: 'underline',
  },
});
