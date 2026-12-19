import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { syncLocalNotificationSchedules } from '@/lib/notification-schedule';

export type NotificationFilter = 'All' | 'Looks' | 'Shopping' | 'Insight';

export type AppNotification = {
  id: string;
  category: Exclude<NotificationFilter, 'All'>;
  title: string;
  body: string;
  createdAt: string;
  route?: string;
  read: boolean;
};

export type NotificationPrefs = {
  dailyLookEnabled: boolean;
  dailyLookTime: string; // HH:mm
  weatherBased: boolean;
  newItemAdded: boolean;
  wardrobeInsights: boolean;
  styleStreak: boolean;
  priceDrop: boolean;
  wishlistUpdates: boolean;
  smartBuy: boolean;
  newFeatures: boolean;
  weeklyRecap: boolean;
};

type NotificationsState = {
  items: AppNotification[];
  prefs: NotificationPrefs;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  ensureSeed: () => void;
  filtered: (filter: NotificationFilter) => AppNotification[];
  unreadCount: () => number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  updatePref: <K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) => void;
  /** Apply OS local schedules from current prefs. */
  syncSchedules: () => Promise<void>;
};

const DEFAULT_PREFS: NotificationPrefs = {
  dailyLookEnabled: true,
  dailyLookTime: '07:00',
  weatherBased: true,
  newItemAdded: true,
  wardrobeInsights: true,
  styleStreak: false,
  priceDrop: true,
  wishlistUpdates: true,
  smartBuy: false,
  newFeatures: true,
  weeklyRecap: true,
};

const LEGACY_SEED_IDS = new Set([
  'n-daily-look',
  'n-gap',
  'n-streak',
  'n-price',
  'n-occasion',
  'n-recap',
]);

function seedNotifications(): AppNotification[] {
  // Start empty — in-app items should come from real looks, gaps, and recaps.
  return [];
}

export function formatTimeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      items: [],
      prefs: DEFAULT_PREFS,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      ensureSeed: () => {
        const items = get().items.filter((item) => !LEGACY_SEED_IDS.has(item.id));
        if (items.length !== get().items.length) {
          set({ items });
          return;
        }
        if (items.length) return;
        set({ items: seedNotifications() });
      },
      filtered: (filter) => {
        const items = get().items;
        if (filter === 'All') return items;
        return items.filter((item) => item.category === filter);
      },
      unreadCount: () => get().items.filter((item) => !item.read).length,
      markRead: (id) => {
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        });
      },
      markAllRead: () => {
        set({ items: get().items.map((item) => ({ ...item, read: true })) });
      },
      remove: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },
      updatePref: (key, value) => {
        set({ prefs: { ...get().prefs, [key]: value } });
        void import('@/lib/api/user-data').then((mod) => mod.syncNotificationPrefsFromLocal());
        void get().syncSchedules();
      },
      syncSchedules: async () => {
        await syncLocalNotificationSchedules(get().prefs);
      },
    }),
    {
      name: 'stylemuse-notifications-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items, prefs: state.prefs }),
      onRehydrateStorage: () => () => {
        useNotificationsStore.setState({ hasHydrated: true });
        const store = useNotificationsStore.getState();
        store.ensureSeed();
        void store.syncSchedules();
      },
    },
  ),
);
