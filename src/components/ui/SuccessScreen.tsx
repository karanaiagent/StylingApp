import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { colors, sizes, spacing, typography } from '@/theme/tokens';

type SuccessScreenProps = {
  title: string;
  body: string;
  ctaLabel: string;
  onCta: () => void;
};

export function SuccessScreen({ title, body, ctaLabel, onCta }: SuccessScreenProps) {
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 140 });
  }, [scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.bottomCta }]}>
      <View style={styles.content}>
        <Animated.View style={[styles.iconWrap, iconStyle]}>
          <Ionicons name="checkmark" size={36} color={colors.ctaText} />
        </Animated.View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
      <Button label={ctaLabel} onPress={onCta} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  iconWrap: {
    width: sizes.successIcon,
    height: sizes.successIcon,
    borderRadius: sizes.successIcon / 2,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    textAlign: 'center',
    maxWidth: 300,
  },
});
