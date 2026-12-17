import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as IntentLauncher from 'expo-intent-launcher';
import * as ExpoLinking from 'expo-linking';
import * as ImagePicker from 'expo-image-picker';
import { router, type Href } from 'expo-router';

import { showAlert } from '@/lib/alert';

export type PermissionType = 'camera' | 'photos' | 'notifications';
export type PermissionStatus = 'granted' | 'undetermined' | 'denied' | 'limited';

const FLAG_ACTIVITY_NEW_TASK = 268435456;

/** Expo Go hosts the experience — open that package's settings, not a missing app id. */
function androidSettingsPackage() {
  if (Constants.appOwnership === 'expo') return 'host.exp.exponent';
  return (
    Application.applicationId ||
    Constants.expoConfig?.android?.package ||
    'host.exp.exponent'
  );
}

async function tryOpen(label: string, action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    return true;
  } catch (error) {
    if (__DEV__) {
      console.warn(`[permissions] openSettings via ${label} failed:`, error);
    }
    return false;
  }
}

async function getNotificationsModule() {
  try {
    const mod = await import('expo-notifications');
    if (typeof mod?.getPermissionsAsync !== 'function') return null;
    if (typeof mod?.requestPermissionsAsync !== 'function') return null;
    return mod;
  } catch {
    return null;
  }
}

export async function getPermissionStatus(type: PermissionType): Promise<PermissionStatus> {
  if (type === 'camera') {
    const current = await ImagePicker.getCameraPermissionsAsync();
    if (current.granted) return 'granted';
    if (current.status === 'undetermined') return 'undetermined';
    return 'denied';
  }

  if (type === 'photos') {
    const current = await ImagePicker.getMediaLibraryPermissionsAsync();
    if (current.granted) return 'granted';
    if (current.accessPrivileges === 'limited') return 'limited';
    if (current.status === 'undetermined') return 'undetermined';
    return 'denied';
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) return Platform.OS === 'web' ? 'granted' : 'undetermined';
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus?.AUTHORIZED) {
    return 'granted';
  }
  if (current.status === 'undetermined') return 'undetermined';
  return 'denied';
}

export async function requestPermission(type: PermissionType): Promise<PermissionStatus> {
  if (type === 'camera') {
    const result = await ImagePicker.requestCameraPermissionsAsync();
    return result.granted ? 'granted' : 'denied';
  }

  if (type === 'photos') {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (result.granted) return 'granted';
    if (result.accessPrivileges === 'limited') return 'limited';
    return 'denied';
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) return Platform.OS === 'web' ? 'granted' : 'denied';
  const result = await Notifications.requestPermissionsAsync();
  if (result.granted) {
    try {
      const { syncDevicePushToken } = await import('@/lib/api/push-tokens');
      await syncDevicePushToken();
    } catch {
      // Simulator / missing projectId / signed out — ignore.
    }
    return 'granted';
  }
  return 'denied';
}

export async function ensurePermission(type: PermissionType, next: string) {
  const status = await getPermissionStatus(type);
  if (status === 'granted' || status === 'limited') {
    router.push(next as Href);
    return status;
  }

  if (status === 'undetermined') {
    router.push(`/permissions/${type}?next=${encodeURIComponent(next)}` as Href);
    return status;
  }

  router.push(
    `/permissions/denied?type=${type}&next=${encodeURIComponent(next)}` as Href,
  );
  return status;
}

/**
 * Open the OS app-settings screen so the user can enable a denied permission.
 * Prefer Android IntentLauncher first — RN `openSettings()` often no-ops or rejects in Expo Go.
 */
export async function openSettings(): Promise<void> {
  if (Platform.OS === 'web') {
    showAlert(
      'Use Expo Go on your phone',
      'System Settings can’t be opened from the browser. Open this project in the Expo Go app, then allow notifications there.',
    );
    return;
  }

  if (Platform.OS === 'android') {
    const pkg = androidSettingsPackage();

    // 1) App notification settings (best for the 7 AM reminder flow)
    if (
      await tryOpen('APP_NOTIFICATION_SETTINGS', () =>
        IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS, {
          extra: {
            'android.provider.extra.APP_PACKAGE': pkg,
            app_package: pkg,
          },
          flags: FLAG_ACTIVITY_NEW_TASK,
        }),
      )
    ) {
      return;
    }

    // 2) App details (Permissions list)
    if (
      await tryOpen('APPLICATION_DETAILS_SETTINGS', () =>
        IntentLauncher.startActivityAsync(
          IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
          {
            data: `package:${pkg}`,
            flags: FLAG_ACTIVITY_NEW_TASK,
          },
        ),
      )
    ) {
      return;
    }

    // 3) RN / Expo helpers
    if (await tryOpen('ExpoLinking.openSettings', () => ExpoLinking.openSettings())) return;
    if (await tryOpen('Linking.openSettings', () => Linking.openSettings())) return;

    if (
      await tryOpen('sendIntent APP_NOTIFICATION_SETTINGS', () =>
        Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
          { key: 'android.provider.extra.APP_PACKAGE', value: pkg },
        ]),
      )
    ) {
      return;
    }

    // 4) At least open the main Settings app
    if (
      await tryOpen('SETTINGS', () =>
        IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS, {
          flags: FLAG_ACTIVITY_NEW_TASK,
        }),
      )
    ) {
      return;
    }

    showAlert(
      'Couldn’t open Settings',
      'Open Settings → Apps → Expo Go (or StyleMuse) → Notifications → Allow, then return here.',
    );
    return;
  }

  // iOS
  if (await tryOpen('app-settings:', () => Linking.openURL('app-settings:'))) return;
  if (await tryOpen('ExpoLinking.openSettings', () => ExpoLinking.openSettings())) return;
  if (await tryOpen('Linking.openSettings', () => Linking.openSettings())) return;

  showAlert(
    'Couldn’t open Settings',
    'Open the iOS Settings app → Expo Go (or StyleMuse) → Notifications → Allow, then return here.',
  );
}

export function usePermission(type: PermissionType) {
  const [status, setStatus] = useState<PermissionStatus>('undetermined');

  const refresh = useCallback(async () => {
    const next = await getPermissionStatus(type);
    setStatus(next);
    return next;
  }, [type]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next = await getPermissionStatus(type);
      if (!cancelled) setStatus(next);
    };
    void load();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [type]);

  return {
    status,
    refresh,
    request: () => requestPermission(type),
    openSettings,
  };
}
