/**
 * Local notification schedules (P2-3 hybrid).
 * Daily look + weekly recap from prefs — no push backend yet.
 */

import { Platform } from 'react-native';
import { router, type Href } from 'expo-router';

import type { NotificationPrefs } from '@/stores/notifications';

export const DAILY_LOOK_NOTIF_ID = 'stylemuse-daily-look';
export const WEEKLY_RECAP_NOTIF_ID = 'stylemuse-weekly-recap';
const CHANNEL_ID = 'stylemuse-default';

let handlerReady = false;
let responseSub: { remove: () => void } | null = null;

async function getNotifications() {
  if (Platform.OS === 'web') return null;
  try {
    const mod = await import('expo-notifications');
    // Expo Go / SDK mismatch can load a broken module (e.g. missing ExpoApplication).
    if (typeof mod?.setNotificationHandler !== 'function') return null;
    if (typeof mod?.addNotificationResponseReceivedListener !== 'function') return null;
    return mod;
  } catch (e) {
    if (__DEV__) console.warn('[notifications] module unavailable:', e);
    return null;
  }
}

function parseDailyTime(hhmm: string) {
  const [hRaw, mRaw] = hhmm.split(':').map((part) => Number(part));
  const hour = Number.isFinite(hRaw) ? Math.min(23, Math.max(0, hRaw!)) : 7;
  const minute = Number.isFinite(mRaw) ? Math.min(59, Math.max(0, mRaw!)) : 0;
  return { hour, minute };
}

async function ensureAndroidChannel(
  Notifications: typeof import('expo-notifications'),
) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'StyleMuse',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#C9A96E',
  });
}

/** Present banners while the app is foregrounded. */
export async function ensureNotificationHandler() {
  try {
    const Notifications = await getNotifications();
    if (!Notifications || handlerReady) return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    handlerReady = true;
  } catch (e) {
    if (__DEV__) console.warn('[notifications] handler setup failed:', e);
  }
}

/**
 * Open in-app routes when the user taps a local notification.
 * Safe to call once from root layout.
 */
export async function ensureNotificationResponseListener() {
  try {
    const Notifications = await getNotifications();
    if (!Notifications || responseSub) return;

    responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { route?: string }
        | undefined;
      const route = data?.route;
      if (route && typeof route === 'string') {
        router.push(route as Href);
      }
    });
  } catch (e) {
    if (__DEV__) console.warn('[notifications] response listener failed:', e);
  }
}

/** Stop daily/weekly OS schedules (logout, delete account, prefs off). */
export async function cancelLocalNotificationSchedules() {
  const Notifications = await getNotifications();
  if (!Notifications) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_LOOK_NOTIF_ID);
  } catch {
    // ignore missing id
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(WEEKLY_RECAP_NOTIF_ID);
  } catch {
    // ignore
  }
}

/**
 * Cancel + reschedule local reminders from notification prefs.
 * No-ops on web / missing permission / Expo Go limits.
 */
export async function syncLocalNotificationSchedules(prefs: NotificationPrefs) {
  try {
    const Notifications = await getNotifications();
    if (!Notifications) return;

    await ensureNotificationHandler();
    await ensureAndroidChannel(Notifications);
    await cancelLocalNotificationSchedules();

    const permissions = await Notifications.getPermissionsAsync();
    const granted =
      permissions.granted ||
      permissions.ios?.status === Notifications.IosAuthorizationStatus?.AUTHORIZED;
    if (!granted) return;

    if (prefs.dailyLookEnabled) {
      const { hour, minute } = parseDailyTime(prefs.dailyLookTime);
      await Notifications.scheduleNotificationAsync({
        identifier: DAILY_LOOK_NOTIF_ID,
        content: {
          title: 'Your Daily Look is Ready',
          body: 'A fresh outfit idea from your wardrobe is waiting.',
          data: { route: '/look/today' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: CHANNEL_ID,
        },
      });
    }

    if (prefs.weeklyRecap) {
      // Sunday 9:00 — weekday 1 = Sunday (Expo calendar convention).
      await Notifications.scheduleNotificationAsync({
        identifier: WEEKLY_RECAP_NOTIF_ID,
        content: {
          title: 'Your Weekly Style Recap',
          body: 'See what you wore and which looks stood out this week.',
          data: { route: '/report' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: 1,
          hour: 9,
          minute: 0,
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch (e) {
    if (__DEV__) console.warn('[notifications] schedule sync failed:', e);
  }
}
