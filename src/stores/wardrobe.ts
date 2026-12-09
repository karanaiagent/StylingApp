import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  generateRemixLooks,
  isUserBackedRemixLook,
  type RemixLook,
} from '@/data/mock-remix-looks';
import { FIRST_UPLOAD_TARGET, SOFT_DELETE_UNDO_MS } from '@/lib/constants';
import {
  ANALYSIS_VERSION,
  analyzeOutfitPhotoAsync,
  type AnalyzedPiece,
  type ColorFamily,
  type OccasionAffinity,
  type PieceCategory,
  type StyleFamily,
} from '@/lib/outfit-analysis';
import { cropAndSaveZone, zonesForOutfitIndex } from '@/lib/piece-crops';
import {
  hardDeleteWardrobeItemsRemote,
  restoreWardrobeItemRemote,
  softDeleteWardrobeItemRemote,
  syncWardrobeItemToCloud,
} from '@/lib/api/user-data';
import { computeWardrobeGaps } from '@/lib/wardrobe-gaps';
import {
  pieceToWardrobeItem,
  type WardrobeGroup,
  type WardrobeItem,
} from '@/lib/wardrobe-items';
import {
  migrateLegacySaveId,
  snapshotToRemixLook,
  type SavedLookSnapshot,
} from '@/lib/saved-looks';
import { EMPTY_STYLE_PREFS, type StylePrefs } from '@/lib/style-prefs';
import {
  clearAllWardrobeImages,
  deleteWardrobeImage,
  hydrateWardrobeImages,
  isWardrobeImageRef,
  resolveOutfitRenderUri,
  saveWardrobeImage,
  wardrobeImageRef,
} from '@/lib/wardrobe-image-store';
import { useOnboardingStore } from '@/stores/onboarding';

export type UploadedOutfit = {
  id: string;
  /** Render URI in memory, or file/ref marker when persisted. */
  uri: string;
  createdAt: string;
  status: 'ready' | 'processing';
  pieces: AnalyzedPiece[];
  dominantColors: ColorFamily[];
  primaryOccasion: keyof OccasionAffinity;
  style: StyleFamily;
  analysisVersion?: number;
};

export type RemixStatus = 'locked' | 'generating' | 'ready';

type WardrobeState = {
  outfits: UploadedOutfit[];
  remixLooks: RemixLook[];
  /** Single Saved list shared by Looks, Today heart, Journal Suggested. */
  savedLookIds: string[];
  /** Snapshots for saves that are not live remix rows (Today / Journal). */
  savedSnapshots: Record<string, SavedLookSnapshot>;
  remixStatus: RemixStatus;
  hasHydrated: boolean;
  /** Soft-deleted closet item ids (Undo within ~5s / until hard purge). */
  deletedItemIds: string[];
  /** Items added via single-item wardrobe add flow. */
  manualItems: WardrobeItem[];
  setHasHydrated: (value: boolean) => void;
  uploadedCount: () => number;
  remainingUploads: () => number;
  isWardrobeReady: () => boolean;
  allPieces: () => AnalyzedPiece[];
  closetItems: () => WardrobeItem[];
  closetItemsByGroup: (group: WardrobeGroup) => WardrobeItem[];
  getClosetItem: (id: string) => WardrobeItem | undefined;
  wardrobeSummary: () => {
    apparelCount: number;
    apparelPreview: WardrobeItem[];
    bagsShoesCount: number;
    bagsShoesPreview: WardrobeItem[];
    jewelleryCount: number;
    jewelleryPreview: WardrobeItem[];
    gapsCount: number;
  };
  addOutfit: (uri: string) => Promise<UploadedOutfit>;
  removeOutfit: (id: string) => void;
  addManualItem: (input: {
    uri: string;
    category: PieceCategory;
    label?: string;
    color?: ColorFamily;
  }) => Promise<WardrobeItem>;
  /** Fix label / category / colour on a closet piece (upload crop or manual). */
  updateClosetItem: (
    id: string,
    patch: { label?: string; category?: PieceCategory; color?: ColorFamily },
  ) => void;
  deleteItem: (id: string) => void;
  restoreItem: (id: string) => void;
  /** Permanently remove soft-deleted pieces + images (after undo window). */
  hardPurgeDeletedItems: (ids?: string[]) => void;
  startRemixGeneration: () => Promise<void>;
  rebuildRemixLooks: () => Promise<void>;
  ensureRemixLooks: () => Promise<void>;
  toggleSaveLook: (lookId: string, snapshot?: SavedLookSnapshot) => void;
  isLookSaved: (lookId: string) => boolean;
  getSavedLooks: () => RemixLook[];
  getSavedSnapshot: (lookId: string) => SavedLookSnapshot | undefined;
  mergeSavedLookIds: (ids: string[]) => void;
  getLookById: (id: string) => RemixLook | undefined;
  resetWardrobeBuild: () => void;
};

const STORAGE_KEY = 'stylemuse-wardrobe-v2';
const LEGACY_KEYS = ['stylemuse-wardrobe-v1'];

/** Pending hard-purge timers keyed by closet item id (cleared on Undo). */
const pendingPurgeTimers = new Map<string, ReturnType<typeof setTimeout>>();

function clearPurgeTimer(id: string) {
  const timer = pendingPurgeTimers.get(id);
  if (!timer) return;
  clearTimeout(timer);
  pendingPurgeTimers.delete(id);
}

function clearAllPurgeTimers() {
  for (const timer of pendingPurgeTimers.values()) clearTimeout(timer);
  pendingPurgeTimers.clear();
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripHeavyUris(uri: string, outfitId: string) {
  if (!uri) return wardrobeImageRef(outfitId);
  if (uri.startsWith('data:') || uri.startsWith('blob:')) return wardrobeImageRef(outfitId);
  if (isWardrobeImageRef(uri)) return uri;
  // Keep compact native/remote paths only.
  if (uri.startsWith('file://') || uri.startsWith('http://') || uri.startsWith('https://')) {
    return uri;
  }
  return wardrobeImageRef(outfitId);
}

function toPersistableOutfit(outfit: UploadedOutfit): UploadedOutfit {
  return {
    ...outfit,
    uri: stripHeavyUris(outfit.uri, outfit.id),
    pieces: (outfit.pieces ?? []).map((piece) => ({
      ...piece,
      outfitId: piece.outfitId || outfit.id,
      // Persist crop refs by piece id so Looks keep garment crops, not full photos.
      imageUri: stripHeavyUris(piece.imageUri || '', piece.id),
    })),
  };
}

function toPersistableLook(look: RemixLook): RemixLook {
  return {
    ...look,
    pieces: (look.pieces ?? []).map((piece) => ({
      ...piece,
      imageUri: stripHeavyUris(piece.imageUri || '', piece.id),
    })),
  };
}

function resolvePieceUri(
  piece: { id: string; outfitId: string; imageUri?: string },
  outfits: UploadedOutfit[],
) {
  const outfit = outfits.find((row) => row.id === piece.outfitId);
  return (
    resolveOutfitRenderUri(piece.id, piece.imageUri) ||
    resolveOutfitRenderUri(piece.outfitId, outfit?.uri || piece.imageUri) ||
    outfit?.uri ||
    piece.imageUri ||
    ''
  );
}

function restoreLookImageUris(look: RemixLook, outfits: UploadedOutfit[]): RemixLook {
  return {
    ...look,
    pieces: (look.pieces ?? []).map((piece) => ({
      ...piece,
      imageUri: resolvePieceUri(piece, outfits),
    })),
  };
}

function withRenderUris(outfits: UploadedOutfit[]): UploadedOutfit[] {
  return outfits.map((outfit) => {
    const renderUri =
      resolveOutfitRenderUri(outfit.id, outfit.uri) ||
      (outfit.uri.startsWith('data:') ||
      outfit.uri.startsWith('blob:') ||
      isWardrobeImageRef(outfit.uri)
        ? ''
        : outfit.uri);
    const uri = renderUri || outfit.uri;
    return {
      ...outfit,
      uri,
      pieces: (outfit.pieces ?? []).map((piece) => ({
        ...piece,
        outfitId: piece.outfitId || outfit.id,
        imageUri: resolvePieceUri({ ...piece, outfitId: piece.outfitId || outfit.id }, [
          { ...outfit, uri },
        ]),
      })),
    };
  });
}

function withAnalyses(outfits: UploadedOutfit[]) {
  // Never invent fake garments synchronously — crops are async.
  return withRenderUris(outfits);
}

function outfitsNeedCropRefresh(outfits: UploadedOutfit[]) {
  // Only rebuild when an upload has no pieces. Existing pieces are never replaced
  // (re-cropping zones was swapping trousers for dresses on refresh).
  return outfits.some((outfit) => !(outfit.pieces && outfit.pieces.length > 0));
}

/**
 * Existing closet pieces are identity-stable. Refresh may restore missing crop
 * bytes, but must never rebuild zone layouts (that replaced trousers with dresses).
 */
async function restorePieceImage(
  piece: AnalyzedPiece,
  sourceUri: string,
  outfitIndex: number,
  outfit: UploadedOutfit,
): Promise<string> {
  const resolved = resolvePieceUri(piece, [{ ...outfit, uri: sourceUri }]);
  if (resolved && !isWardrobeImageRef(resolved)) return resolved;

  const zones = zonesForOutfitIndex(outfitIndex);
  const zone =
    zones.find((row) => row.category === piece.category) ||
    zones.find((row) => row.label.toLowerCase() === piece.label.toLowerCase()) ||
    zones[0];
  if (!zone || !sourceUri) return sourceUri || piece.imageUri || '';

  const stored = await cropAndSaveZone(sourceUri, zone, piece.id);
  return resolveOutfitRenderUri(piece.id, stored) || stored || sourceUri;
}

async function reanalyzeOutfits(outfits: UploadedOutfit[]): Promise<UploadedOutfit[]> {
  const next: UploadedOutfit[] = [];
  for (let index = 0; index < outfits.length; index += 1) {
    const outfit = outfits[index]!;
    const sourceUri = resolveOutfitRenderUri(outfit.id, outfit.uri) || outfit.uri;

    // Keep every existing piece id/tag/image identity — colour edits must survive refresh.
    if (outfit.pieces?.length) {
      const pieces: AnalyzedPiece[] = [];
      for (const piece of outfit.pieces) {
        const imageUri = await restorePieceImage(piece, sourceUri, index, outfit);
        pieces.push({
          ...piece,
          imageUri,
          analysisVersion: ANALYSIS_VERSION,
        });
      }
      next.push({
        ...outfit,
        uri: sourceUri,
        pieces,
        dominantColors:
          outfit.dominantColors?.length > 0
            ? outfit.dominantColors
            : pieces.slice(0, 2).map((piece) => piece.color),
        analysisVersion: ANALYSIS_VERSION,
        status: 'ready',
      });
      continue;
    }

    // First analysis only when an upload has no pieces yet.
    const analysis = await analyzeOutfitPhotoAsync(outfit.id, sourceUri, index);
    next.push({
      ...outfit,
      uri: sourceUri,
      pieces: analysis.pieces,
      dominantColors: analysis.dominantColors,
      primaryOccasion: analysis.primaryOccasion,
      style: analysis.style,
      analysisVersion: ANALYSIS_VERSION,
      status: 'ready',
    });
  }
  return next;
}

function manualAsPieces(items: WardrobeItem[]): AnalyzedPiece[] {
  return items.map((item) => ({
    id: item.id,
    outfitId: item.outfitId,
    imageUri:
      resolveOutfitRenderUri(item.outfitId, item.imageUri) ||
      resolveOutfitRenderUri(item.id, item.imageUri) ||
      item.imageUri,
    category: item.category,
    label: item.label,
    color: item.color,
    style: (item.style as StyleFamily) || 'smart',
    focus: item.focus || 'center',
    occasions: {
      Casual: 0.9,
      Work: 0.85,
      Date: 0.8,
      Weekend: 0.9,
    },
    analysisVersion: ANALYSIS_VERSION,
  }));
}

function looksAreMatched(
  looks: RemixLook[],
  outfits: UploadedOutfit[],
  deletedItemIds: string[] = [],
) {
  if (outfits.length < FIRST_UPLOAD_TARGET) return false;
  if (outfitsNeedCropRefresh(outfits)) return false;
  if (looks.length < 1) return false;
  if (!looks.every(isUserBackedRemixLook)) return false;
  if (deletedItemIds.length) {
    const deleted = new Set(deletedItemIds);
    if (looks.some((look) => look.pieces.some((piece) => deleted.has(piece.id)))) {
      return false;
    }
  }
  return true;
}

function outfitsWithoutDeleted(outfits: UploadedOutfit[], deleted: Set<string>) {
  return outfits.map((outfit) => ({
    ...outfit,
    pieces: (outfit.pieces ?? []).filter((piece) => !deleted.has(piece.id)),
  }));
}

function stripDeletedFromRemixLooks(looks: RemixLook[], deleted: Set<string>) {
  return looks
    .map((look) => ({
      ...look,
      pieces: (look.pieces ?? []).filter((piece) => !deleted.has(piece.id)),
      sourceOutfitIds: Array.from(
        new Set(
          (look.pieces ?? [])
            .filter((piece) => !deleted.has(piece.id))
            .map((piece) => piece.outfitId)
            .filter(Boolean),
        ),
      ),
    }))
    .filter((look) => look.pieces.length >= 2);
}

function purgeSavedForDeleted(
  savedLookIds: string[],
  savedSnapshots: Record<string, SavedLookSnapshot>,
  remixLooks: RemixLook[],
  deleted: Set<string>,
) {
  const remixById = new Map(remixLooks.map((look) => [look.id, look]));
  const nextSnapshots: Record<string, SavedLookSnapshot> = {};
  const nextIds: string[] = [];

  for (const id of savedLookIds) {
    const remix = remixById.get(id);
    const snap = savedSnapshots[id];
    const pieces = remix?.pieces ?? snap?.pieces ?? [];
    if (pieces.some((piece) => deleted.has(piece.id))) {
      continue;
    }
    nextIds.push(id);
    if (snap) nextSnapshots[id] = snap;
  }

  return { savedLookIds: nextIds, savedSnapshots: nextSnapshots };
}

function readStylePrefs(): StylePrefs {
  try {
    const state = useOnboardingStore.getState();
    return {
      bodyShape: state.bodyShape,
      dressCodes: state.dressCodes ?? [],
      styleVibes: state.styleVibes ?? [],
      favoriteColorHexes: state.favoriteColorHexes ?? [],
    };
  } catch {
    return EMPTY_STYLE_PREFS;
  }
}

/** Drop deleted pieces from Today / alternate without creating an import cycle. */
function scrubDailyLooksForDeleted(deletedIds: string[]) {
  if (!deletedIds.length) return;
  const deleted = new Set(deletedIds);
  queueMicrotask(() => {
    try {
      // Lazy require avoids wardrobe ↔ look circular init issues.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { useLookStore } = require('@/stores/look') as typeof import('@/stores/look');
      const state = useLookStore.getState();
      const scrub = (look: (typeof state)['todayLook']) => {
        if (!look) return null;
        if (!look.liveItems?.length) return look;
        if (!look.liveItems.some((item) => deleted.has(item.id))) return look;
        const liveItems = look.liveItems.filter((item) => !deleted.has(item.id));
        if (!liveItems.length) return null;
        return {
          ...look,
          liveItems,
          itemIds: liveItems.map((item) => item.id),
          slots: {
            ...look.slots,
            outfit: liveItems
              .filter((item) =>
                ['top', 'bottom', 'outerwear', 'dress'].includes(item.category),
              )
              .map((item) => item.id),
          },
        };
      };
      useLookStore.setState({
        todayLook: scrub(state.todayLook),
        alternateLook: scrub(state.alternateLook),
      });
    } catch {
      // Look store may be unavailable during early boot — ignore.
    }
  });
}

async function buildLooksFromState(
  get: () => WardrobeState,
  set: (partial: Partial<WardrobeState>) => void,
  waitMs: number,
) {
  if (get().outfits.length < FIRST_UPLOAD_TARGET) return;
  set({ remixStatus: 'generating' });
  await delay(waitMs);
  const deleted = new Set(get().deletedItemIds);
  const current = get().outfits;
  // Only re-crop when analysis is stale — otherwise keep edited tags intact.
  const analyzed = outfitsNeedCropRefresh(current)
    ? await reanalyzeOutfits(current)
    : withAnalyses(current);
  // Persist full analyses (for Undo), but remix only from non-deleted pieces.
  const outfitsForRemix = outfitsWithoutDeleted(analyzed, deleted);
  const extras = manualAsPieces(
    get().manualItems.filter((item) => !deleted.has(item.id)),
  );
  const remixLooks = generateRemixLooks(
    outfitsForRemix,
    extras,
    readStylePrefs(),
  ).map((look) => restoreLookImageUris(look, analyzed));
  const purged = purgeSavedForDeleted(
    get().savedLookIds,
    get().savedSnapshots,
    remixLooks,
    deleted,
  );
  set({
    outfits: analyzed,
    remixStatus: 'ready',
    remixLooks,
    savedLookIds: purged.savedLookIds,
    savedSnapshots: purged.savedSnapshots,
  });
}

/**
 * Rebuild Looks from the current closet tags without re-running crop analysis.
 * Used after user edits (label/category/colour) so custom tags are not wiped.
 */
function refreshRemixPreservingPieces(
  get: () => WardrobeState,
  set: (partial: Partial<WardrobeState>) => void,
) {
  if (get().outfits.length < FIRST_UPLOAD_TARGET) return;
  const deleted = new Set(get().deletedItemIds);
  const outfits = withAnalyses(get().outfits);
  const outfitsForRemix = outfitsWithoutDeleted(outfits, deleted);
  const extras = manualAsPieces(
    get().manualItems.filter((item) => !deleted.has(item.id)),
  );
  const remixLooks = generateRemixLooks(
    outfitsForRemix,
    extras,
    readStylePrefs(),
  ).map((look) => restoreLookImageUris(look, outfits));
  const purged = purgeSavedForDeleted(
    get().savedLookIds,
    get().savedSnapshots,
    remixLooks,
    deleted,
  );
  set({
    remixStatus: 'ready',
    remixLooks,
    savedLookIds: purged.savedLookIds,
    savedSnapshots: purged.savedSnapshots,
  });
}

function clearLegacyQuotaBombsSync() {
  // Free localStorage immediately on web so rehydrate doesn't crash on quota.
  if (typeof window !== 'undefined' && window.localStorage) {
    for (const key of [...LEGACY_KEYS, STORAGE_KEY]) {
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        if (key !== STORAGE_KEY || raw.includes('data:image')) {
          window.localStorage.removeItem(key);
        }
      } catch {
        try {
          window.localStorage.removeItem(key);
        } catch {
          // ignore
        }
      }
    }
  }
}

async function clearLegacyQuotaBombs() {
  for (const key of LEGACY_KEYS) {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw && raw.includes('data:image')) {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

clearLegacyQuotaBombsSync();
void clearLegacyQuotaBombs();

export const useWardrobeStore = create<WardrobeState>()(
  persist(
    (set, get) => ({
      outfits: [],
      remixLooks: [],
      savedLookIds: [],
      savedSnapshots: {},
      remixStatus: 'locked',
      hasHydrated: false,
      deletedItemIds: [],
      manualItems: [],

      setHasHydrated: (value) => set({ hasHydrated: value }),

      uploadedCount: () => get().outfits.length,

      remainingUploads: () => Math.max(0, FIRST_UPLOAD_TARGET - get().outfits.length),

      isWardrobeReady: () =>
        get().outfits.length >= FIRST_UPLOAD_TARGET && get().remixStatus === 'ready',

      allPieces: () => withAnalyses(get().outfits).flatMap((outfit) => outfit.pieces),

      closetItems: () => {
        const deleted = new Set(get().deletedItemIds);
        const outfits = withAnalyses(get().outfits);
        const fromOutfits = outfits.flatMap((outfit) =>
          (outfit.pieces ?? []).map((piece) => {
            const resolved = resolvePieceUri(piece, outfits);
            const imageUri =
              resolved && !isWardrobeImageRef(resolved) ? resolved : '';
            return pieceToWardrobeItem(
              {
                ...piece,
                imageUri,
              },
              outfit.createdAt,
            );
          }),
        );
        const manual = get().manualItems.map((item) => {
          const resolved =
            resolveOutfitRenderUri(item.id, item.imageUri) ||
            resolveOutfitRenderUri(item.outfitId, item.imageUri) ||
            item.imageUri ||
            '';
          return {
            ...item,
            imageUri: resolved && !isWardrobeImageRef(resolved) ? resolved : '',
          };
        });
        return [...fromOutfits, ...manual]
          .filter((item) => !deleted.has(item.id))
          .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      },

      closetItemsByGroup: (group) => get().closetItems().filter((item) => item.group === group),

      getClosetItem: (id) => {
        const deleted = new Set(get().deletedItemIds);
        if (deleted.has(id)) {
          // Still resolvable for restore UX / detail while toast is open.
          const outfits = withAnalyses(get().outfits);
          const all = [
            ...outfits.flatMap((outfit) =>
              (outfit.pieces ?? []).map((piece) =>
                pieceToWardrobeItem(
                  {
                    ...piece,
                    imageUri: resolvePieceUri(piece, outfits) || piece.imageUri || outfit.uri,
                  },
                  outfit.createdAt,
                ),
              ),
            ),
            ...get().manualItems,
          ];
          return all.find((item) => item.id === id);
        }
        return get().closetItems().find((item) => item.id === id);
      },

      wardrobeSummary: () => {
        const items = get().closetItems();
        const apparel = items.filter((i) => i.group === 'apparel');
        const bagsShoes = items.filter((i) => i.group === 'bags_shoes');
        const jewellery = items.filter((i) => i.group === 'jewellery');
        const gapsCount = computeWardrobeGaps(items, [], 3).length;
        return {
          apparelCount: apparel.length,
          apparelPreview: apparel.slice(0, 4),
          bagsShoesCount: bagsShoes.length,
          bagsShoesPreview: bagsShoes.slice(0, 4),
          jewelleryCount: jewellery.length,
          jewelleryPreview: jewellery.slice(0, 4),
          gapsCount,
        };
      },

      addOutfit: async (uri) => {
        // Wardrobe build is capped at FIRST_UPLOAD_TARGET (15).
        if (get().outfits.length >= FIRST_UPLOAD_TARGET) {
          return get().outfits[get().outfits.length - 1]!;
        }
        const id = `outfit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const index = get().outfits.length;
        const storedRef = await saveWardrobeImage(id, uri);
        const renderUri = resolveOutfitRenderUri(id, storedRef) || storedRef;
        const analysis = await analyzeOutfitPhotoAsync(id, renderUri, index);
        const outfit: UploadedOutfit = {
          id,
          uri: renderUri,
          createdAt: new Date().toISOString(),
          status: 'ready',
          pieces: analysis.pieces,
          dominantColors: analysis.dominantColors,
          primaryOccasion: analysis.primaryOccasion,
          style: analysis.style,
          analysisVersion: ANALYSIS_VERSION,
        };
        set({ outfits: [...get().outfits, outfit] });
        for (const piece of outfit.pieces ?? []) {
          const item = pieceToWardrobeItem(piece, outfit.createdAt);
          void syncWardrobeItemToCloud(item, 'upload');
        }
        return outfit;
      },

      removeOutfit: (id) => {
        const target = get().outfits.find((o) => o.id === id);
        const removedPieceIds = (target?.pieces ?? []).map((piece) => piece.id);
        removedPieceIds.forEach(clearPurgeTimer);
        void deleteWardrobeImage(id);
        target?.pieces?.forEach((piece) => {
          void deleteWardrobeImage(piece.id);
        });
        const outfits = get().outfits.filter((o) => o.id !== id);
        const remixStatus =
          outfits.length < FIRST_UPLOAD_TARGET ? 'locked' : get().remixStatus;
        const deleted = new Set(removedPieceIds);
        const remixLooks =
          remixStatus === 'ready'
            ? stripDeletedFromRemixLooks(get().remixLooks, deleted)
            : [];
        const purged = purgeSavedForDeleted(
          get().savedLookIds,
          get().savedSnapshots,
          remixLooks,
          deleted,
        );
        set({
          outfits,
          remixStatus,
          remixLooks,
          savedLookIds: purged.savedLookIds,
          savedSnapshots: purged.savedSnapshots,
          deletedItemIds: get().deletedItemIds.filter((itemId) => !deleted.has(itemId)),
        });
        scrubDailyLooksForDeleted(removedPieceIds);
        if (remixStatus === 'ready') {
          void get().rebuildRemixLooks();
        }
      },

      addManualItem: async ({ uri, category, label, color }) => {
        const id = `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const outfitId = `manual-${id}`;
        let renderUri = uri;
        try {
          const storedRef = await saveWardrobeImage(id, uri);
          renderUri = resolveOutfitRenderUri(id, storedRef) || storedRef || uri;
        } catch {
          renderUri = uri;
        }
        const piece: AnalyzedPiece = {
          id,
          outfitId,
          imageUri: renderUri,
          category,
          label: label || category.charAt(0).toUpperCase() + category.slice(1),
          color: color ?? 'taupe',
          style: 'smart',
          focus: 'center',
          occasions: {
            Casual: 0.9,
            Work: 0.85,
            Date: 0.8,
            Weekend: 0.9,
          },
          analysisVersion: ANALYSIS_VERSION,
        };
        const item = pieceToWardrobeItem(piece, new Date().toISOString());
        set({ manualItems: [item, ...get().manualItems] });
        void syncWardrobeItemToCloud(item, 'manual');
        // Rebuild looks so the new piece enters remix when wardrobe is ready.
        if (get().outfits.length >= FIRST_UPLOAD_TARGET) {
          void get().rebuildRemixLooks();
        }
        return item;
      },

      updateClosetItem: (id, patch) => {
        const nextLabel = patch.label?.trim();
        const nextCategory = patch.category;
        const nextColor = patch.color;
        if (!nextLabel && !nextCategory && !nextColor) return;

        const manualIndex = get().manualItems.findIndex((item) => item.id === id);
        if (manualIndex >= 0) {
          const current = get().manualItems[manualIndex]!;
          const category = nextCategory ?? current.category;
          const color = nextColor ?? current.color;
          const label =
            nextLabel ||
            current.label ||
            category.charAt(0).toUpperCase() + category.slice(1);
          const refreshed = pieceToWardrobeItem(
            {
              id: current.id,
              outfitId: current.outfitId,
              imageUri: current.imageUri,
              category,
              label,
              color,
              style: (current.style as StyleFamily) || 'smart',
              focus: current.focus,
              occasions: {
                Casual: 0.9,
                Work: 0.85,
                Date: 0.8,
                Weekend: 0.9,
              },
              analysisVersion: ANALYSIS_VERSION,
            },
            current.addedAt,
            {
              wornCount: current.wornCount,
              lastWornAt: current.lastWornAt,
              metal: category === 'jewellery' ? current.metal : undefined,
            },
          );
          const manualItems = [...get().manualItems];
          manualItems[manualIndex] = refreshed;
          set({ manualItems });
        } else {
          let found = false;
          const outfits = get().outfits.map((outfit) => {
            let touched = false;
            const pieces = (outfit.pieces ?? []).map((piece) => {
              if (piece.id !== id) return piece;
              found = true;
              touched = true;
              return {
                ...piece,
                label: nextLabel || piece.label,
                category: nextCategory ?? piece.category,
                color: nextColor ?? piece.color,
              };
            });
            if (!touched) return outfit;
            return {
              ...outfit,
              pieces,
              dominantColors: pieces.slice(0, 2).map((piece) => piece.color),
            };
          });
          if (!found) return;
          set({ outfits });
        }

        // Refresh Looks from edited tags — do NOT reanalyze (that wiped user edits).
        refreshRemixPreservingPieces(get, set);

        const synced = get().getClosetItem(id);
        if (synced) {
          const isManual = synced.outfitId.startsWith('manual-');
          void syncWardrobeItemToCloud(synced, isManual ? 'manual' : 'upload');
        }

        // Keep Today's / Alternate live items in sync with the new tags.
        queueMicrotask(() => {
          try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const { useLookStore } = require('@/stores/look') as typeof import('@/stores/look');
            const updated = get().getClosetItem(id);
            if (!updated) return;
            const patchLive = (look: ReturnType<typeof useLookStore.getState>['todayLook']) => {
              if (!look?.liveItems?.length) return look;
              if (!look.liveItems.some((row) => row.id === id)) return look;
              return {
                ...look,
                liveItems: look.liveItems.map((row) =>
                  row.id === id
                    ? {
                        ...row,
                        name: updated.label,
                        category: updated.category as typeof row.category,
                        colors: [updated.color],
                        image: updated.imageUri ? { uri: updated.imageUri } : row.image,
                      }
                    : row,
                ),
              };
            };
            const state = useLookStore.getState();
            useLookStore.setState({
              todayLook: patchLive(state.todayLook),
              alternateLook: patchLive(state.alternateLook),
            });
          } catch {
            // ignore
          }
        });
      },

      deleteItem: (id) => {
        if (get().deletedItemIds.includes(id)) return;
        const deletedItemIds = [...get().deletedItemIds, id];
        const deleted = new Set(deletedItemIds);

        // Instantly strip the piece from every live remix / saved entry.
        const remixLooks = stripDeletedFromRemixLooks(get().remixLooks, deleted);
        const purged = purgeSavedForDeleted(
          get().savedLookIds,
          get().savedSnapshots,
          remixLooks,
          deleted,
        );

        set({
          deletedItemIds,
          remixLooks,
          savedLookIds: purged.savedLookIds,
          savedSnapshots: purged.savedSnapshots,
        });
        scrubDailyLooksForDeleted(deletedItemIds);
        void softDeleteWardrobeItemRemote(id);

        // Rebuild Looks without the deleted piece (Undo still works via restore).
        if (get().outfits.length >= FIRST_UPLOAD_TARGET) {
          void get().rebuildRemixLooks();
        }

        // After the Undo toast window, permanently drop piece + image (P2-4).
        clearPurgeTimer(id);
        const timer = setTimeout(() => {
          pendingPurgeTimers.delete(id);
          get().hardPurgeDeletedItems([id]);
        }, SOFT_DELETE_UNDO_MS);
        pendingPurgeTimers.set(id, timer);
      },

      restoreItem: (id) => {
        if (!get().deletedItemIds.includes(id)) return;
        clearPurgeTimer(id);
        set({
          deletedItemIds: get().deletedItemIds.filter((itemId) => itemId !== id),
        });
        void restoreWardrobeItemRemote(id);
        if (get().outfits.length >= FIRST_UPLOAD_TARGET) {
          void get().rebuildRemixLooks();
        }
      },

      hardPurgeDeletedItems: (ids) => {
        const targets = (ids?.length ? ids : get().deletedItemIds).filter((id) =>
          get().deletedItemIds.includes(id),
        );
        if (!targets.length) return;

        const deleted = new Set(targets);
        for (const id of targets) clearPurgeTimer(id);

        // Drop crop / manual image bytes from disk / IndexedDB.
        for (const outfit of get().outfits) {
          for (const piece of outfit.pieces ?? []) {
            if (deleted.has(piece.id)) void deleteWardrobeImage(piece.id);
          }
        }
        for (const item of get().manualItems) {
          if (!deleted.has(item.id)) continue;
          void deleteWardrobeImage(item.id);
          if (item.outfitId) void deleteWardrobeImage(item.outfitId);
        }

        const outfits = get().outfits.map((outfit) => {
          const pieces = (outfit.pieces ?? []).filter((piece) => !deleted.has(piece.id));
          if (pieces.length === (outfit.pieces ?? []).length) return outfit;
          return {
            ...outfit,
            pieces,
            dominantColors:
              pieces.length > 0
                ? pieces.slice(0, 2).map((piece) => piece.color)
                : outfit.dominantColors,
          };
        });
        const manualItems = get().manualItems.filter((item) => !deleted.has(item.id));
        const deletedItemIds = get().deletedItemIds.filter((id) => !deleted.has(id));
        const remixLooks = stripDeletedFromRemixLooks(get().remixLooks, deleted);
        const purged = purgeSavedForDeleted(
          get().savedLookIds,
          get().savedSnapshots,
          remixLooks,
          deleted,
        );

        void hardDeleteWardrobeItemsRemote(targets);

        set({
          outfits,
          manualItems,
          deletedItemIds,
          remixLooks,
          savedLookIds: purged.savedLookIds,
          savedSnapshots: purged.savedSnapshots,
        });
      },

      startRemixGeneration: async () => {
        const outfits = withAnalyses(get().outfits);
        if (outfits.length < FIRST_UPLOAD_TARGET) return;
        if (looksAreMatched(get().remixLooks, outfits, get().deletedItemIds)) {
          if (get().remixStatus !== 'ready') set({ remixStatus: 'ready', outfits });
          return;
        }
        await buildLooksFromState(get, set, 1200);
      },

      rebuildRemixLooks: async () => {
        if (get().outfits.length < FIRST_UPLOAD_TARGET) return;
        set({ remixLooks: [] });
        await buildLooksFromState(get, set, 600);
      },

      ensureRemixLooks: async () => {
        if (!get().hasHydrated) return;
        if (get().outfits.length < FIRST_UPLOAD_TARGET) return;
        const outfits = withAnalyses(get().outfits);
        if (
          looksAreMatched(get().remixLooks, outfits, get().deletedItemIds) &&
          get().remixStatus === 'ready'
        ) {
          return;
        }
        await buildLooksFromState(get, set, 500);
      },

      toggleSaveLook: (lookId, snapshot) => {
        const id = migrateLegacySaveId(lookId);
        const saved = get().savedLookIds;
        if (saved.includes(id)) {
          const nextSnapshots = { ...get().savedSnapshots };
          delete nextSnapshots[id];
          set({
            savedLookIds: saved.filter((row) => row !== id),
            savedSnapshots: nextSnapshots,
          });
          return;
        }

        const nextSnapshots = { ...get().savedSnapshots };
        const remix = get().remixLooks.find((look) => look.id === id);
        if (snapshot) {
          nextSnapshots[id] = { ...snapshot, id };
        } else if (!remix) {
          // Keep prior snapshot if re-saving without a payload.
        }

        set({
          savedLookIds: [...saved, id],
          savedSnapshots: nextSnapshots,
        });
      },

      isLookSaved: (lookId) => {
        const id = migrateLegacySaveId(lookId);
        return get().savedLookIds.includes(id);
      },

      getSavedLooks: () => {
        const { remixLooks, savedLookIds, savedSnapshots } = get();
        const remixById = new Map(remixLooks.map((look) => [look.id, look]));
        const rows: RemixLook[] = [];
        for (const id of savedLookIds) {
          const remix = remixById.get(id);
          if (remix) {
            rows.push(remix);
            continue;
          }
          const snap = savedSnapshots[id];
          if (snap) rows.push(snapshotToRemixLook(snap));
        }
        return rows;
      },

      getSavedSnapshot: (lookId) => get().savedSnapshots[migrateLegacySaveId(lookId)],

      mergeSavedLookIds: (ids) => {
        if (!ids.length) return;
        const existing = new Set(get().savedLookIds);
        let changed = false;
        for (const raw of ids) {
          const id = migrateLegacySaveId(raw);
          if (!existing.has(id)) {
            existing.add(id);
            changed = true;
          }
        }
        if (changed) set({ savedLookIds: Array.from(existing) });
      },

      getLookById: (id) => get().remixLooks.find((look) => look.id === id),

      resetWardrobeBuild: () => {
        clearAllPurgeTimers();
        void clearAllWardrobeImages();
        get().outfits.forEach((outfit) => {
          void deleteWardrobeImage(outfit.id);
        });
        get().manualItems.forEach((item) => {
          void deleteWardrobeImage(item.outfitId);
          void deleteWardrobeImage(item.id);
        });
        set({
          outfits: [],
          remixLooks: [],
          savedLookIds: [],
          savedSnapshots: {},
          remixStatus: 'locked',
          deletedItemIds: [],
          manualItems: [],
        });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Never persist data:/blob: image bytes — only refs/paths + metadata.
        outfits: state.outfits.map(toPersistableOutfit),
        remixLooks: state.remixLooks.map(toPersistableLook),
        savedLookIds: state.savedLookIds,
        savedSnapshots: state.savedSnapshots,
        remixStatus: state.remixStatus,
        deletedItemIds: state.deletedItemIds,
        manualItems: state.manualItems.map((item) => ({
          ...item,
          imageUri: stripHeavyUris(item.imageUri, item.outfitId),
        })),
      }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          useWardrobeStore.setState({ hasHydrated: true });
          return;
        }

        void (async () => {
          const current = useWardrobeStore.getState();
          const cleaned = current.outfits.map((outfit) => toPersistableOutfit(outfit));
          const manual = (current.manualItems ?? []).map((item) => ({
            ...item,
            imageUri: stripHeavyUris(item.imageUri, item.id || item.outfitId),
          }));
          const pieceRefs = cleaned.flatMap((outfit) =>
            (outfit.pieces ?? []).map((piece) => ({
              id: piece.id,
              uri: piece.imageUri || wardrobeImageRef(piece.id),
            })),
          );
          await hydrateWardrobeImages([
            ...cleaned.map((outfit) => ({ id: outfit.id, uri: outfit.uri })),
            ...pieceRefs,
            ...manual.map((item) => ({ id: item.id, uri: item.imageUri })),
            ...manual.map((item) => ({ id: item.outfitId, uri: item.imageUri })),
          ]);
          // Cap at 15 — trim any accidental extras from earlier builds.
          let outfits = withRenderUris(cleaned).slice(0, FIRST_UPLOAD_TARGET);
          const manualItems = manual.map((item) => ({
            ...item,
            imageUri:
              resolveOutfitRenderUri(item.id, item.imageUri) ||
              resolveOutfitRenderUri(item.outfitId, item.imageUri) ||
              item.imageUri,
          }));

          useWardrobeStore.setState({
            outfits,
            manualItems,
            deletedItemIds: current.deletedItemIds ?? [],
            savedSnapshots: current.savedSnapshots ?? {},
            savedLookIds: (current.savedLookIds ?? []).map(migrateLegacySaveId),
            hasHydrated: true,
          });

          // Undo toast is gone across sessions — hard-purge any leftover soft-deletes.
          const staleDeletes = current.deletedItemIds ?? [];
          if (staleDeletes.length) {
            useWardrobeStore.getState().hardPurgeDeletedItems(staleDeletes);
          }

          const live = useWardrobeStore.getState();
          outfits = live.outfits;
          const liveManual = live.manualItems;
          const liveDeleted = live.deletedItemIds;

          if (outfits.length < FIRST_UPLOAD_TARGET) return;

          const needsCrop = outfitsNeedCropRefresh(outfits);
          const needsLooks =
            current.remixStatus === 'generating' ||
            needsCrop ||
            !looksAreMatched(current.remixLooks ?? [], outfits, liveDeleted);

          // Rebuild Looks when needed — only re-crop when analysis is actually stale
          // so a page refresh cannot wipe user label/category/colour edits.
          if (needsLooks) {
            useWardrobeStore.setState({ remixStatus: 'generating' });
            if (needsCrop) {
              outfits = await reanalyzeOutfits(outfits);
            }
            const deleted = new Set(useWardrobeStore.getState().deletedItemIds);
            const remixLooks = generateRemixLooks(
              outfitsWithoutDeleted(outfits, deleted),
              manualAsPieces(liveManual.filter((item) => !deleted.has(item.id))),
              readStylePrefs(),
            ).map((look) => restoreLookImageUris(look, outfits));
            useWardrobeStore.setState({
              outfits,
              remixStatus: 'ready',
              remixLooks,
            });
            return;
          }

          const remixLooks = (current.remixLooks ?? []).map((look) =>
            restoreLookImageUris(look as RemixLook, outfits),
          );
          useWardrobeStore.setState({
            remixStatus: 'ready',
            remixLooks,
          });
        })();
      },
    },
  ),
);
