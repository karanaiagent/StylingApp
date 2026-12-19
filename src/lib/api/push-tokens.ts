import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { canUsePushNotifications } from '@/lib/notifications-api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type PushPlatform = 'ios' | 'android' | 'web';

function platformForDevice(): PushPlatform {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

function expoProjectId(): string | undefined {
  return (
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas
      ?.projectId
  );
}

/** Read Expo push token when permission is already granted (best-effort). */
export async function getDevicePushToken(): Promise<string | null> {
  if (Platform.OS === 'web' || !canUsePushNotifications()) return null;
  try {
    const Notifications = await import('expo-notifications/build/getExpoPushTokenAsync');
    const permissions = await import('expo-notifications/build/NotificationPermissions');
    if (typeof permissions.getPermissionsAsync !== 'function') return null;
    if (typeof Notifications.getExpoPushTokenAsync !== 'function') return null;

    const perms = await permissions.getPermissionsAsync();
    if (!perms.granted) return null;
    const projectId = expoProjectId();
    const result = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    return result.data || null;
  } catch (e) {
    // Common on Expo Go SDK mismatches (missing ExpoApplication) / simulators.
    if (__DEV__) console.warn('[push] getExpoPushTokenAsync unavailable:', e);
    return null;
  }
}

export async function registerPushToken(input: {
  userId: string;
  token: string;
  platform?: PushPlatform;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase is not configured' };
  }
  const token = input.token.trim();
  if (!token) return { ok: false, error: 'Empty push token' };

  const { error } = await supabase.from('push_tokens').upsert(
    {
      user_id: input.userId,
      token,
      platform: input.platform ?? platformForDevice(),
    },
    { onConflict: 'user_id,token' },
  );

  if (error) {
    if (__DEV__) console.warn('[push] upsert failed:', error.message);
    return { ok: false, error: error.message };
  }
  if (__DEV__) console.log('[push] token registered');
  return { ok: true };
}

/** Remove all tokens for a user (logout / delete account). */
export async function unregisterPushTokens(
  userId: string | null | undefined,
): Promise<void> {
  if (!userId || !isSupabaseConfigured()) return;
  const { error } = await supabase.from('push_tokens').delete().eq('user_id', userId);
  if (error && __DEV__) console.warn('[push] delete failed:', error.message);
}

/**
 * If signed in + notifications allowed, upsert this device token.
 * Safe to call often (unique on user_id + token). Never throws.
 */
export async function syncDevicePushToken(): Promise<void> {
  try {
    if (!isSupabaseConfigured()) return;
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    if (!userId) return;

    const token = await getDevicePushToken();
    if (!token) return;
    await registerPushToken({ userId, token });
  } catch (e) {
    if (__DEV__) console.warn('[push] syncDevicePushToken failed:', e);
  }
}
