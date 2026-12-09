import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ColorFamily, PieceCategory } from '@/lib/outfit-analysis';
import type { WardrobeGap } from '@/lib/wardrobe-gaps';
import type { ShopOffer } from '@/lib/shop-offers';
import { useWardrobeStore } from '@/stores/wardrobe';

export type WishlistItem = {
  id: string;
  gapId: string;
  offerId: string;
  name: string;
  brand: string;
  title: string;
  price: number | null;
  savedPrice: number | null;
  latestPrice: number | null;
  currency: string;
  url: string;
  imageUri?: string;
  colorName: string;
  colorHex: string;
  colorFamily: ColorFamily;
  category: PieceCategory;
  sizeHint: string;
  description: string;
  tags: string[];
  unlocksCount: number;
  savedAt: string;
  /** Only true when a real price API reports a drop — never invented. */
  priceDropped: boolean;
};

type WishlistState = {
  items: WishlistItem[];
  addOffers: (gap: WardrobeGap, offers: ShopOffer[]) => void;
  removeItem: (id: string) => void;
  restoreItem: (item: WishlistItem) => void;
  /**
   * Move purchased wishlist rows into the wardrobe.
   * Requires a real photo URI — never inserts a flat colour placeholder.
   */
  markPurchased: (
    ids: string[],
    photoUri: string,
  ) => Promise<{ itemIds: string[]; unlocksCount: number; name: string }>;
  /** No shopping backend yet — clears stale drop flags and returns none. */
  refreshPriceDrops: () => Promise<WishlistItem[]>;
  clear: () => void;
};

function isSolidColorPlaceholder(uri?: string | null) {
  if (!uri) return true;
  return (
    uri.includes('singlecolorimage.com') ||
    uri.startsWith('data:image/svg') ||
    /^https?:\/\/via\.placeholder\.com/i.test(uri)
  );
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],

      addOffers: (gap, offers) => {
        if (!offers.length) return;
        const existing = new Set(get().items.map((item) => item.offerId));
        const next: WishlistItem[] = offers
          .filter((offer) => !existing.has(offer.id))
          .map((offer) => ({
            id: `wish-${offer.id}`,
            gapId: gap.id,
            offerId: offer.id,
            name: gap.name,
            brand: offer.retailer,
            title: offer.title,
            price: offer.price,
            savedPrice: offer.price,
            latestPrice: offer.price,
            currency: offer.currency,
            url: offer.url,
            imageUri: offer.imageUri,
            colorName: gap.colorName,
            colorHex: gap.colorHex,
            colorFamily: gap.colorFamily,
            category: gap.category,
            sizeHint: offer.sizeHint,
            description: offer.description,
            tags: gap.tags,
            unlocksCount: gap.unlocksCount,
            savedAt: new Date().toISOString(),
            priceDropped: false,
          }));
        if (!next.length) return;
        set({ items: [...next, ...get().items] });
      },

      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },

      restoreItem: (item) => {
        if (get().items.some((row) => row.id === item.id)) return;
        set({ items: [item, ...get().items] });
      },

      markPurchased: async (ids, photoUri) => {
        const selected = get().items.filter((item) => ids.includes(item.id));
        if (!selected.length) {
          return { itemIds: [], unlocksCount: 0, name: '' };
        }
        if (!photoUri || isSolidColorPlaceholder(photoUri)) {
          throw new Error('Add a photo of what you bought to save it in your wardrobe.');
        }

        const createdIds: string[] = [];
        let unlocksCount = 0;
        let name = selected[0]!.name;

        for (const wish of selected) {
          const item = await useWardrobeStore.getState().addManualItem({
            uri: photoUri,
            category: wish.category,
            label: wish.name,
            color: wish.colorFamily,
          });
          createdIds.push(item.id);
          unlocksCount = Math.max(unlocksCount, wish.unlocksCount);
          name = wish.name;
        }

        set({ items: get().items.filter((item) => !ids.includes(item.id)) });
        return { itemIds: createdIds, unlocksCount, name };
      },

      refreshPriceDrops: async () => {
        // No live price feed yet — never invent drops.
        const cleared = get().items.map((item) =>
          item.priceDropped ? { ...item, priceDropped: false } : item,
        );
        if (cleared.some((item, i) => item !== get().items[i])) {
          set({ items: cleared });
        }
        return [];
      },

      clear: () => set({ items: [] }),
    }),
    {
      name: 'stylemuse-wishlist-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
