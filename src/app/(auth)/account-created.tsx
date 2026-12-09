import { useEffect } from 'react';
import {
  BackHandler,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, spacing, typography } from '@/theme/tokens';

const HERO = require('@/assets/images/welcome.jpg');
/** welcome.jpg is 1200×900 landscape — crop toward the hanging clothes. */
const IMG_RATIO = 1200 / 900;
const SUBJECT_X = 0.62;

export default function AccountCreatedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const establishSession = useAuthStore((s) => s.establishSession);
  const setStep = useOnboardingStore((s) => s.setStep);
  const { width: winW, height: winH } = useWindowDimensions();
  const width = Math.min(winW, 430);
  // Match Figma: wardrobe fills most of the frame and fades into the copy block.
  // Reserve enough bottom space so copy + Done never clip on short phones.
  const contentReserve = 210 + Math.max(insets.bottom, spacing.sm);
  const heroH = Math.max(280, Math.min(winH * 0.72, winH - contentReserve));
  const imgW = Math.max(heroH * IMG_RATIO, width);
  const imgH = imgW / IMG_RATIO;
  const imgLeft = Math.min(0, Math.max(width - imgW, width / 2 - imgW * SUBJECT_X));

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  return (
    <View style={styles.outer}>
      <View style={[styles.screen, { width }]}>
        <View style={[styles.hero, { height: heroH }]}>
          <Image
            source={HERO}
            contentFit="cover"
            style={{
              position: 'absolute',
              top: 0,
              height: imgH,
              width: imgW,
              left: imgLeft,
            }}
            transition={0}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.72)', '#FFFFFF']}
            locations={[0.52, 0.82, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <Animated.View
          entering={FadeIn.duration(400)}
          style={[
            styles.content,
            {
              paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.bottomCta,
            },
          ]}>
          <View style={styles.copy}>
            <Text style={styles.welcome}>Welcome to</Text>
            <BrandLogo size="lg" />
            <Text style={styles.body}>
              Your account has been created. Let&apos;s get started on your style journey.
            </Text>
          </View>

          <Button
            label="Done"
            onPress={() => {
              // Session already confirmed on verify; keep idempotent.
              establishSession();
              setStep('skin_intro');
              router.replace('/(onboarding)/skin-intro');
            }}
          />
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
    overflow: 'hidden',
  },
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    backgroundColor: '#EDE8E1',
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  welcome: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 22,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: spacing.xs,
  },
});
