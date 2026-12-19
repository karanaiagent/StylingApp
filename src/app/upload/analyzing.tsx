import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { ANALYSIS_STEPS } from '@/data/mock-daily-log';
import { useJournalStore } from '@/stores/journal';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export default function AnalyzingOutfitScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ uri?: string }>();
  const uri = typeof params.uri === 'string' ? params.uri : '';
  const upsertDailyLog = useJournalStore((s) => s.upsertDailyLog);
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!uri) {
      router.replace('/upload/daily');
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Start crop+closet match in parallel with the step animation.
    const logPromise = upsertDailyLog(uri);

    ANALYSIS_STEPS.forEach((_, index) => {
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          setStepIndex(index);
          setProgress(Math.round(((index + 1) / ANALYSIS_STEPS.length) * 100));
        }, 450 * (index + 1)),
      );
    });

    const minMs = 450 * ANALYSIS_STEPS.length + 500;
    timers.push(
      setTimeout(() => {
        void logPromise.then((log) => {
          if (cancelled) return;
          setProgress(100);
          router.replace({
            pathname: '/upload/logged',
            params: { logId: log.id },
          });
        });
      }, minMs),
    );

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [router, upsertDailyLog, uri]);

  const size = 200;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress / 100);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing.xxl }]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/upload/daily')}
        style={styles.back}>
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </Pressable>

      <Text style={styles.title}>Analyzing Your Outfit</Text>
      <Text style={styles.subtitle}>
        Matching today&apos;s outfit to the clothes in your wardrobe…
      </Text>

      <View style={styles.ringWrap}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.goldMuted}
            strokeWidth={stroke}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.gold}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.photoCircle}>
          {uri ? (
            <Image source={{ uri }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={[styles.photo, { backgroundColor: colors.cream }]} />
          )}
        </View>
      </View>

      <Text style={styles.finding}>Finding fashion details...</Text>
      <Text style={styles.percent}>{progress}%</Text>

      <View style={styles.steps}>
        {ANALYSIS_STEPS.map((step, index) => {
          const done = index < stepIndex || progress === 100;
          const current = index === stepIndex && progress < 100;
          return (
            <View key={step.id} style={styles.stepRow}>
              <View
                style={[
                  styles.stepDot,
                  done && styles.stepDone,
                  current && styles.stepCurrent,
                ]}>
                {done ? (
                  <Ionicons name="checkmark" size={14} color={colors.ctaText} />
                ) : null}
              </View>
              <Text style={styles.stepLabel}>{step.label}</Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.footer}>
        This may take a few seconds. We&apos;re analyzing your style with care.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screen,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  title: {
    ...typography.h1,
    marginTop: spacing.md,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  ringWrap: {
    alignSelf: 'center',
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCircle: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: 'hidden',
    backgroundColor: colors.cream,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  finding: {
    ...typography.bodyPrimary,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  percent: {
    ...typography.eyebrow,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  steps: {
    marginTop: spacing.xxl,
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  stepDone: {
    backgroundColor: '#6B8F71',
    borderColor: '#6B8F71',
  },
  stepCurrent: {
    borderColor: colors.gold,
  },
  stepLabel: {
    ...typography.bodyPrimary,
  },
  footer: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: 'auto',
    paddingTop: spacing.xl,
  },
});
