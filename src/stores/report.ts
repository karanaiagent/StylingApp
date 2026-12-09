import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  buildWeeklyReport,
  previousWeekStarts,
  type WeeklyReport,
} from '@/lib/weekly-report';
import { useJournalStore } from '@/stores/journal';
import { useWardrobeStore } from '@/stores/wardrobe';

type ReportState = {
  reports: WeeklyReport[];
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  ensureReports: () => WeeklyReport[];
  getById: (id: string) => WeeklyReport | undefined;
  latest: () => WeeklyReport | undefined;
  list: () => WeeklyReport[];
  clear: () => void;
};

function snapshotInputs() {
  const logs = useJournalStore.getState().logs.map((log) => ({
    date: log.date,
    matched: log.matched,
    detectedItems: log.detectedItems,
  }));
  const looks = useWardrobeStore.getState().remixLooks.map((look) => ({
    id: look.id,
    createdAt: (look as { createdAt?: string }).createdAt,
  }));
  const items = useWardrobeStore.getState().closetItems();
  return { logs, looks, items };
}

function buildHistory(count = 4): WeeklyReport[] {
  const { logs, looks, items } = snapshotInputs();
  return previousWeekStarts(count)
    .map((start) => buildWeeklyReport({ weekStart: start, logs, looks, items }))
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

export const useReportStore = create<ReportState>()(
  persist(
    (set, get) => ({
      reports: [],
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      ensureReports: () => {
        // Always rebuild from live journal/wardrobe — never keep invented demo stats.
        const next = buildHistory(4);
        set({ reports: next });
        return next;
      },
      getById: (id) => {
        get().ensureReports();
        return get().reports.find((r) => r.id === id);
      },
      latest: () => {
        const list = get().ensureReports();
        return list[0];
      },
      list: () => get().ensureReports(),
      clear: () => set({ reports: [] }),
    }),
    {
      // v2 drops cached fake empty-week reports from v1.
      name: 'stylemuse-weekly-reports-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ reports: state.reports }),
      onRehydrateStorage: () => () => {
        useReportStore.setState({ hasHydrated: true });
        try {
          void AsyncStorage.removeItem('stylemuse-weekly-reports-v1');
        } catch {
          // ignore
        }
      },
    },
  ),
);
