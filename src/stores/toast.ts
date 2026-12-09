import { create } from 'zustand';

type ToastAction = {
  label: string;
  onPress: () => void;
};

type ToastState = {
  message: string | null;
  action: ToastAction | null;
  show: (message: string, action?: ToastAction | null, durationMs?: number) => void;
  hide: () => void;
};

let hideTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  action: null,
  show: (message, action = null, durationMs = 5000) => {
    if (hideTimer) clearTimeout(hideTimer);
    set({ message, action });
    hideTimer = setTimeout(() => {
      set({ message: null, action: null });
      hideTimer = null;
    }, durationMs);
  },
  hide: () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = null;
    set({ message: null, action: null });
  },
}));
