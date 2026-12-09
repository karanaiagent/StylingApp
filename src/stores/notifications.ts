import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { syncNotificationPrefsFromLocal } from '@/lib/api/user-data';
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

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function seedNotifications(): AppNotification[] {
  return [
    {
      id: 'n-daily-look',
      category: 'Looks',
      title: 'Your Daily Look is Ready',
      body: 'A new outfit was curated for today’s weather and your wardrobe.',
      createdAt: hoursAgo(1),
      route: '/look/today',
      read: false,
    },
    {
      id: 'n-gap',
      category: 'Insight',
      title: 'Wardrobe Gap Found',
      body: 'Adding a tailored blazer could unlock several new combinations.',
      createdAt: hoursAgo(1),
      route: '/wardrobe/insights',
      read: false,
    },
    {
      id: 'n-streak',
      category: 'Looks',
      title: 'Style Streak!',
      body: 'You’ve been styling consistently — keep the momentum going.',
      createdAt: hoursAgo(2),
      route: '/(tabs)/home',
      read: false,
    },
    {
      id: 'n-price',
      category: 'Shopping',
      title: 'Compare wishlist prices',
      body: 'Open a saved retailer search to compare current prices on their site.',
      createdAt: hoursAgo(26),
      route: '/wardrobe/wishlist',
      read: true,
    },
    {
      id: 'n-occasion',
      category: 'Looks',
      title: 'Try Occasion Mode',
      body: 'Set your upcoming events to get more targeted outfit suggestions.',
      createdAt: hoursAgo(48),
      route: '/look/occasion',
      read: true,
    },
    {
      id: 'n-recap',
      category: 'Insight',
      title: 'Your Weekly Style Recap',
      body: 'You created new looks and logged outfits this week — open your recap.',
      createdAt: hoursAgo(72),
      route: '/report/latest',
      read: true,
    },
  ];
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
        if (get().items.length) return;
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
        void syncNotificationPrefsFromLocal();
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
