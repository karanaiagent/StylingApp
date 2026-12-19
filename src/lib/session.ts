import { deleteWardrobeImage, USER_IMAGE_IDS } from '@/lib/wardrobe-image-store';
import { useJournalStore } from '@/stores/journal';
import { useLookStore } from '@/stores/look';
import { useNotificationsStore } from '@/stores/notifications';
import { useOnboardingStore } from '@/stores/onboarding';
import { useReportStore } from '@/stores/report';
import { useWardrobeStore } from '@/stores/wardrobe';
import { useWishlistStore } from '@/stores/wishlist';

/**
 * Wipe device-local user data so a new account never inherits
 * the previous user's name-adjacent profile, outfits, or journal.
 */
export function clearUserScopedData() {
  useWardrobeStore.getState().resetWardrobeBuild();
  useOnboardingStore.getState().reset();
  useJournalStore.getState().reset();
  useLookStore.getState().resetSession();
  useWishlistStore.getState().clear();
  useReportStore.getState().clear();
  void deleteWardrobeImage(USER_IMAGE_IDS.face);
  void deleteWardrobeImage(USER_IMAGE_IDS.avatar);

  useNotificationsStore.setState({ items: [] });
  useNotificationsStore.getState().ensureSeed();
}

function waitForPersistHydration(store: {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
}): Promise<void> {
  if (store.persist.hasHydrated()) return Promise.resolve();
  return new Promise((resolve) => {
    const unsub = store.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
  });
}

export async function waitForLocalUserStores(): Promise<void> {
  await Promise.all([
    waitForPersistHydration(useWardrobeStore),
    waitForPersistHydration(useOnboardingStore),
  ]);
  if (useWardrobeStore.getState().hasHydrated) return;
  await new Promise<void>((resolve) => {
    const unsub = useWardrobeStore.subscribe((state) => {
      if (!state.hasHydrated) return;
      unsub();
      resolve();
    });
  });
}

/**
 * Bind phone-local data to the signed-in user.
 * Unknown or mismatched owners are wiped before any cloud hydrate.
 */
export async function bindLocalDataToUser(userId: string) {
  await waitForLocalUserStores();
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) {
    clearUserScopedData();
    // Lazy import avoids a session ↔ auth require cycle.
    void import('@/stores/auth').then(({ useAuthStore }) => {
      useAuthStore.setState({ avatarUri: null });
    });
  }
  useWardrobeStore.setState({ ownerUserId: userId });
}
