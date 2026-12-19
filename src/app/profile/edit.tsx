import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/ui/Button';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { CITY_SUGGESTIONS, searchCities } from '@/data/cities';
import { fetchWeatherForCoords } from '@/lib/weather';
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore } from '@/stores/onboarding';
import { colors, fonts, radii, spacing, typography } from '@/theme/tokens';

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fullName = useAuthStore((s) => s.fullName);
  const email = useAuthStore((s) => s.email);
  const avatarUri = useAuthStore((s) => s.avatarDisplayUri());
  const authProvider = useAuthStore((s) => s.authProvider);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const location = useOnboardingStore((s) => s.location);
  const setLocation = useOnboardingStore((s) => s.setLocation);

  const [name, setName] = useState(fullName);
  const [mail, setMail] = useState(email);
  const [pendingAvatar, setPendingAvatar] = useState<string | null>(null);
  const avatar = pendingAvatar ?? avatarUri;
  const [city, setCity] = useState(location?.city ?? '');
  const [photoSheet, setPhotoSheet] = useState(false);
  const [citySheet, setCitySheet] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [emailNote, setEmailNote] = useState<string | null>(null);
  const cityMatches = useMemo(() => searchCities(cityQuery, 40), [cityQuery]);

  const dirty = useMemo(() => {
    return (
      name.trim() !== fullName ||
      mail.trim().toLowerCase() !== email ||
      avatar !== avatarUri ||
      city !== (location?.city ?? '')
    );
  }, [name, mail, avatar, city, fullName, email, avatarUri, location?.city]);

  const pickLibrary = async () => {
    setPhotoSheet(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) setPendingAvatar(result.assets[0].uri);
  };

  const takePhoto = async () => {
    setPhotoSheet(false);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) setPendingAvatar(result.assets[0].uri);
  };

  const save = async () => {
    const emailChanged = mail.trim().toLowerCase() !== email;
    await updateProfile({
      fullName: name,
      email: mail,
      // '' sentinel = user removed photo this session
      avatarUri: avatar ? avatar : null,
    });
    setPendingAvatar(null);
    if (city && city !== location?.city) {
      const match = CITY_SUGGESTIONS.find((c) => c.name === city);
      const lat = match?.lat ?? location?.lat ?? 0;
      const lng = match?.lng ?? location?.lng ?? 0;
      const weather = await fetchWeatherForCoords(lat, lng);
      setLocation({
        city,
        lat,
        lng,
        ...(weather ?? {
          climateLabel: 'Weather unavailable',
          styleHint: 'Outfit advice will refresh when weather is available.',
        }),
      });
    }
    if (emailChanged) {
      setEmailNote('Check your new inbox to confirm the email change.');
    } else {
      router.back();
    }
  };

  const initial = (name || 'S').trim().charAt(0).toUpperCase();

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <ProfileHeader title="Edit Profile" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => setPhotoSheet(true)} style={styles.avatarWrap}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
          )}
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={14} color={colors.ctaText} />
          </View>
        </Pressable>

        <Field label="FULL NAME" value={name} onChangeText={setName} />
        <Field
          label="EMAIL"
          value={mail}
          onChangeText={setMail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {emailNote ? <Text style={styles.note}>{emailNote}</Text> : null}
        <Pressable onPress={() => setCitySheet(true)}>
          <Field label="LOCATION" value={city} editable={false} placeholder="Select city" />
        </Pressable>
        {authProvider === 'email' ? (
          <View style={styles.passwordRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>PASSWORD</Text>
              <Text style={styles.fieldValue}>••••••••</Text>
              <View style={styles.hairline} />
            </View>
            <Pressable onPress={() => router.push('/profile/change-password')}>
              <Text style={styles.change}>Change</Text>
            </Pressable>
          </View>
        ) : null}

        <Button
          label="Update Profile"
          onPress={save}
          disabled={!dirty}
          style={{ marginTop: spacing.xxl }}
        />
      </ScrollView>

      <Modal visible={photoSheet} transparent animationType="fade" onRequestClose={() => setPhotoSheet(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPhotoSheet(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Button label="Take Photo" onPress={takePhoto} />
            <Button label="Choose from Library" variant="secondary" onPress={pickLibrary} />
            {avatar ? (
              <Button
                label="Remove"
                variant="text"
                onPress={() => {
                  // Sentinel so Save clears the stored avatar.
                  setPendingAvatar('');
                  setPhotoSheet(false);
                }}
              />
            ) : null}
            <Button label="Cancel" variant="secondary" onPress={() => setPhotoSheet(false)} />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={citySheet}
        transparent
        animationType="fade"
        onRequestClose={() => setCitySheet(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCitySheet(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>Choose location</Text>
            <TextInput
              value={cityQuery}
              onChangeText={setCityQuery}
              placeholder="Search city"
              placeholderTextColor={colors.placeholder}
              style={styles.citySearch}
              autoCorrect={false}
              autoCapitalize="words"
            />
            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {cityMatches.map((item) => (
                <Pressable
                  key={item.name}
                  onPress={() => {
                    setCity(item.name);
                    setCityQuery('');
                    setCitySheet(false);
                  }}
                  style={styles.cityRow}>
                  <Text style={styles.cityText}>{item.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  editable = true,
  placeholder,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText?: (v: string) => void;
  editable?: boolean;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  keyboardType?: 'default' | 'email-address';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        style={styles.fieldValue}
      />
      <View style={styles.hairline} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.screen,
    alignItems: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    marginTop: spacing.md,
  },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarFallback: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fonts.heading,
    fontSize: 34,
    color: colors.primary,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { width: '100%' },
  fieldLabel: { ...typography.fieldTitle, marginBottom: 6 },
  fieldValue: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
    paddingVertical: 4,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.divider,
    marginTop: 6,
  },
  note: { ...typography.caption, alignSelf: 'stretch', color: colors.primary },
  passwordRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  change: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.primary,
    marginBottom: 10,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.dimOverlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.photo,
    borderTopRightRadius: radii.photo,
    padding: spacing.xxl,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  sheetTitle: { ...typography.title },
  citySearch: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  cityRow: {
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  cityText: { ...typography.bodyPrimary },
});
