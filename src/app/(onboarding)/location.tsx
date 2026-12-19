import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';

import { OnboardingScaffold } from '@/components/onboarding/OnboardingScaffold';
import { searchCities } from '@/data/cities';
import { fetchWeatherForCoords } from '@/lib/weather';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, sizes, spacing, typography } from '@/theme/tokens';

const useFahrenheit = Platform.OS !== 'web' && false; // default °C; flip with locale later

function formatTemp(celsius: number) {
  if (useFahrenheit) return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  return `${celsius}°C`;
}

export default function LocationScreen() {
  const router = useRouter();
  const location = useOnboardingStore((s) => s.location);
  const setLocation = useOnboardingStore((s) => s.setLocation);
  const setStep = useOnboardingStore((s) => s.setStep);

  const [query, setQuery] = useState(location?.city ?? '');
  const [focused, setFocused] = useState(false);

  const matches = useMemo(() => searchCities(query, 12), [query]);

  const selectCity = async (city: string, lat: number, lng: number) => {
    setQuery(city);
    setFocused(false);
    setLocation({ city, lat, lng });
    const weather = await fetchWeatherForCoords(lat, lng);
    if (!weather) {
      setLocation({
        city,
        lat,
        lng,
        climateLabel: 'Weather unavailable',
        styleHint: 'Outfit advice will refresh when weather is available.',
      });
      return;
    }
    setLocation({
      city,
      lat,
      lng,
      ...weather,
    });
  };

  const useCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const pos = await Location.getCurrentPositionAsync({});
    const places = await Location.reverseGeocodeAsync({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    });
    const place = places[0];
    const city = [place?.city || place?.subregion, place?.region || place?.country]
      .filter(Boolean)
      .join(', ');
    await selectCity(city || 'Current location', pos.coords.latitude, pos.coords.longitude);
  };

  return (
    <OnboardingScaffold
      eyebrow="WEATHER SYNC"
      title="Set Your Location"
      subtitle="Tailor daily suggestions dynamically to local weather patterns and fabrics."
      primaryLabel="Continue"
      primaryDisabled={!location}
      onPrimary={() => {
        setStep('dress_code');
        router.push('/(onboarding)/dress-code');
      }}>
      <View style={styles.fieldBlock}>
        <Text style={typography.fieldTitle}>Your City</Text>
        <View style={[styles.field, focused && styles.fieldFocused]}>
          <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              setFocused(true);
            }}
            onFocus={() => setFocused(true)}
            placeholder="Search city (e.g. Mumbai, Delhi)"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            autoCorrect={false}
            autoCapitalize="words"
          />
        </View>

        {focused ? (
          <View style={styles.dropdown}>
            <Pressable style={styles.currentRow} onPress={useCurrentLocation}>
              <Ionicons name="navigate-outline" size={16} color={colors.primary} />
              <Text style={styles.currentText}>Use my current location</Text>
            </Pressable>
            <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled style={styles.dropdownList}>
              {matches.length ? (
                matches.map((city) => (
                  <Pressable
                    key={city.name}
                    style={styles.cityRow}
                    onPress={() => void selectCity(city.name, city.lat, city.lng)}>
                    <Text style={styles.cityName}>{city.name}</Text>
                  </Pressable>
                ))
              ) : (
                <View style={styles.cityRow}>
                  <Text style={styles.emptyText}>No cities match “{query.trim()}”</Text>
                </View>
              )}
            </ScrollView>
          </View>
        ) : null}
      </View>

      {location ? (
        <View style={styles.climateCard}>
          <Text style={styles.cityTitle}>{location.city}</Text>
          <Text style={styles.climateEyebrow}>Current Seasonal Climate</Text>
          <View style={styles.weatherIcon}>
            <Ionicons name="partly-sunny-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.divider} />
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>FORECAST</Text>
              <Text style={styles.statValue}>
                {location.minToday == null || location.maxToday == null
                  ? '—'
                  : `${formatTemp(location.minToday)} – ${formatTemp(location.maxToday)}`}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>CLIMATE</Text>
              <Text style={styles.statValue}>{location.climateLabel || '—'}</Text>
            </View>
          </View>
          <View style={styles.hint}>
            <Ionicons name="sparkles-outline" size={14} color={colors.gold} />
            <Text style={styles.hintText}>
              {location.styleHint || 'Checking today’s forecast…'}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.privacy}>
        <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
        <Text style={styles.privacyText}>
          We use your city only to personalize recommendations for your climate. You can
          change it anytime.
        </Text>
      </View>
    </OnboardingScaffold>
  );
}

const styles = StyleSheet.create({
  fieldBlock: {
    gap: spacing.sm,
    zIndex: 2,
  },
  field: {
    minHeight: sizes.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fieldFocused: {
    borderColor: colors.borderFocused,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 14,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.background,
    overflow: 'hidden',
    maxHeight: 280,
  },
  dropdownList: {
    maxHeight: 220,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  currentText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.primary,
  },
  cityRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  cityName: {
    ...typography.bodyPrimary,
  },
  emptyText: {
    ...typography.caption,
  },
  climateCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.card,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  cityTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
  },
  climateEyebrow: {
    ...typography.caption,
  },
  weatherIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    ...typography.eyebrow,
    color: colors.textSecondary,
    fontSize: 11,
  },
  statValue: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  hint: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
  },
  hintText: {
    ...typography.caption,
    color: colors.textPrimary,
    flex: 1,
  },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  privacyText: {
    ...typography.caption,
    flex: 1,
  },
});
