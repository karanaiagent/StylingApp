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

  useNotificationsStore.setState({ items: [] });
  useNotificationsStore.getState().ensureSeed();
}
