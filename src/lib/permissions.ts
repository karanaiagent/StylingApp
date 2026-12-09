import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router, type Href } from 'expo-router';

export type PermissionType = 'camera' | 'photos' | 'notifications';
export type PermissionStatus = 'granted' | 'undetermined' | 'denied' | 'limited';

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

export function openSettings() {
  return Linking.openSettings();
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
