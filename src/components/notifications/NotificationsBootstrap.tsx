import { useEffect } from 'react';

import { syncDevicePushToken } from '@/lib/api/push-tokens';
import {
  cancelLocalNotificationSchedules,
  ensureNotificationHandler,
  ensureNotificationResponseListener,
} from '@/lib/notification-schedule';
import { useAuthStore } from '@/stores/auth';
import { useNotificationsStore } from '@/stores/notifications';

/** Sets handlers + syncs local schedules / push token once auth is ready. */
export function NotificationsBootstrap() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const authHydrated = useAuthStore((s) => s.hasHydrated);
  const notifHydrated = useNotificationsStore((s) => s.hasHydrated);
  const syncSchedules = useNotificationsStore((s) => s.syncSchedules);

  useEffect(() => {
    void ensureNotificationHandler();
    void ensureNotificationResponseListener();
  }, []);

  useEffect(() => {
    if (!authHydrated || !notifHydrated) return;
    if (!isLoggedIn) {
      // Cold start already logged out — clear any leftover OS schedules.
      void cancelLocalNotificationSchedules();
      return;
    }
    void syncSchedules();
    void syncDevicePushToken();
  }, [authHydrated, notifHydrated, isLoggedIn, syncSchedules]);

  return null;
}
