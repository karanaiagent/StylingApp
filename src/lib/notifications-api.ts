import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';

type NotificationsApi = {
  setNotificationHandler: (handler: {
    handleNotification: () => Promise<{
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
      shouldShowBanner: boolean;
      shouldShowList: boolean;
    }>;
  }) => void;
  addNotificationResponseReceivedListener: (
    listener: (response: {
      notification: { request: { content: { data?: unknown } } };
    }) => void,
  ) => { remove: () => void };
  setNotificationChannelAsync: (
    channelId: string,
    channel: {
      name: string;
      importance: number;
      vibrationPattern?: number[];
      lightColor?: string;
    },
  ) => Promise<unknown>;
  getPermissionsAsync: () => Promise<{
    granted: boolean;
    status: string;
    ios?: { status?: number };
  }>;
  requestPermissionsAsync: () => Promise<{ granted: boolean; status: string }>;
  cancelScheduledNotificationAsync: (id: string) => Promise<void>;
  scheduleNotificationAsync: (request: unknown) => Promise<string>;
  AndroidImportance: { DEFAULT: number };
  IosAuthorizationStatus: { AUTHORIZED: number };
  SchedulableTriggerInputTypes: { DAILY: string; WEEKLY: string };
};

let cached: NotificationsApi | null | undefined;

export function isExpoGo() {
  return Constants.appOwnership === 'expo';
}

export function hasNativeModule(name: string) {
  try {
    return Boolean(requireOptionalNativeModule(name));
  } catch {
    return false;
  }
}

/** Push tokens need ExpoApplication and are unavailable in Android Expo Go. */
export function canUsePushNotifications() {
  if (Platform.OS === 'web') return false;
  if (isExpoGo() && Platform.OS === 'android') return false;
  return hasNativeModule('ExpoApplication') && hasNativeModule('ExpoNotifications');
}

/**
 * Load local notification APIs without the expo-notifications barrel.
 * The barrel eagerly imports getExpoPushTokenAsync → expo-application,
 * and ExpoApplication throws when the native module is missing in Expo Go.
 */
export async function loadLocalNotifications(): Promise<NotificationsApi | null> {
  if (cached !== undefined) return cached;
  if (Platform.OS === 'web') {
    cached = null;
    return null;
  }
  if (!hasNativeModule('ExpoNotifications')) {
    cached = null;
    return null;
  }

  try {
    const [
      permissions,
      permissionTypes,
      handler,
      emitter,
      channel,
      channelTypes,
      schedule,
      cancel,
      triggerTypes,
    ] = await Promise.all([
      import('expo-notifications/build/NotificationPermissions'),
      import('expo-notifications/build/NotificationPermissions.types'),
      import('expo-notifications/build/NotificationsHandler'),
      import('expo-notifications/build/NotificationsEmitter'),
      import('expo-notifications/build/setNotificationChannelAsync'),
      import('expo-notifications/build/NotificationChannelManager.types'),
      import('expo-notifications/build/scheduleNotificationAsync'),
      import('expo-notifications/build/cancelScheduledNotificationAsync'),
      import('expo-notifications/build/Notifications.types'),
    ]);

    cached = {
      setNotificationHandler: handler.setNotificationHandler,
      addNotificationResponseReceivedListener:
        emitter.addNotificationResponseReceivedListener,
      setNotificationChannelAsync: channel.setNotificationChannelAsync,
      getPermissionsAsync: permissions.getPermissionsAsync,
      requestPermissionsAsync: permissions.requestPermissionsAsync,
      cancelScheduledNotificationAsync: cancel.cancelScheduledNotificationAsync,
      scheduleNotificationAsync: schedule.scheduleNotificationAsync as (
        request: unknown,
      ) => Promise<string>,
      AndroidImportance: channelTypes.AndroidImportance,
      IosAuthorizationStatus: permissionTypes.IosAuthorizationStatus,
      SchedulableTriggerInputTypes: triggerTypes.SchedulableTriggerInputTypes,
    };
    return cached;
  } catch (error) {
    if (__DEV__) console.warn('[notifications] local module unavailable:', error);
    cached = null;
    return null;
  }
}
