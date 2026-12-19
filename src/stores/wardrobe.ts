import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  generateRemixLooks,
  isUserBackedRemixLook,
  type RemixLook,
} from '@/data/mock-remix-looks';
import { FIRST_UPLOAD_TARGET, REMIX_MATCH_VERSION, SOFT_DELETE_UNDO_MS } from '@/lib/constants';
import { generateLookImage } from '@/lib/api/generate-look';
import {
  clearRemoteRemixLooks,
  fetchRemoteRemixLooks,
  pieceSnapshotForLook,
  upsertPendingRemixLook,
} from '@/lib/api/looks-sync';
import { remoteIdForLocal } from '@/lib/api/remote-ids';
import { uploadUserImage } from '@/lib/api/storage';
import { lookCoverImageId, resolvedLookCoverUri } from '@/lib/look-cover';
import {
  ANALYSIS_VERSION,
  ItemTagError,
  analyzeOutfitPhotoAsync,
  isFallbackItemLabel,
  type AnalyzedPiece,
  type ColorFamily,
  type OccasionAffinity,
  type PieceCategory,
  type StyleFamily,
} from '@/lib/outfit-analysis';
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
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore } from '@/stores/onboarding';

async function syncWardrobeItemToCloud(
  ...args: Parameters<
    typeof import('@/lib/api/user-data').syncWardrobeItemToCloud
  >
) {
  const mod = await import('@/lib/api/user-data');
  return mod.syncWardrobeItemToCloud(...args);
}

async function softDeleteWardrobeItemRemote(localId: string) {
  const mod = await import('@/lib/api/user-data');
  return mod.softDeleteWardrobeItemRemote(localId);
}

async function restoreWardrobeItemRemote(localId: string) {
  const mod = await import('@/lib/api/user-data');
  return mod.restoreWardrobeItemRemote(localId);
}

async function hardDeleteWardrobeItemsRemote(localIds: string[]) {
  const mod = await import('@/lib/api/user-data');
  return mod.hardDeleteWardrobeItemsRemote(localIds);
}

async function syncOutfitUploadToCloud(
  outfit: Parameters<
    typeof import('@/lib/api/user-data').syncOutfitUploadToCloud
  >[0],
) {
  const mod = await import('@/lib/api/user-data');
  return mod.syncOutfitUploadToCloud(outfit);
}

async function deleteOutfitUploadRemote(localId: string) {
  const mod = await import('@/lib/api/user-data');
  return mod.deleteOutfitUploadRemote(localId);
}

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

export type RemixStatus = 'locked' | 'generating' | 'review' | 'ready';

type WardrobeState = {
  outfits: UploadedOutfit[];
  remixLooks: RemixLook[];
  /** Single Saved list shared by Looks, Today heart, Journal Suggested. */
  savedLookIds: string[];
  /** Snapshots for saves that are not live remix rows (Today / Journal). */
  savedSnapshots: Record<string, SavedLookSnapshot>;
  remixStatus: RemixStatus;
  remixError: string | null;
  lookReviewAccepted: boolean;
  hasHydrated: boolean;
  /** Soft-deleted closet item ids (Undo within ~5s / until hard purge). */
  deletedItemIds: string[];
  /** Items added via single-item wardrobe add flow. */
  manualItems: WardrobeItem[];
  /** Auth user this local closet belongs to — never reuse across accounts. */
  ownerUserId: string | null;
  setHasHydrated: (value: boolean) => void;
  uploadedCount: () => number;
  remainingUploads: () => number;
  isWardrobeReady: () => boolean;
  allPieces: () => AnalyzedPiece[];
  closetItems: () => WardrobeItem[];
  /** Outfit photos when present; otherwise restored closet pieces as look sources. */
  lookOutfits: () => UploadedOutfit[];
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
  acceptFirstLookAndGenerateRest: () => Promise<void>;
  restoreRemoteRemixLooks: () => Promise<void>;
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

function hasGeneratedCover(look: RemixLook) {
  return Boolean(resolvedLookCoverUri(look));
}

function stripHeavyUris(uri: string, outfitId: string) {
  // Always persist stable refs — absolute file:// paths break when the app
  // container UUID changes on mobile (Expo Go updates / reinstalls).
  if (!uri) return wardrobeImageRef(outfitId);
  if (isWardrobeImageRef(uri)) return uri;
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
  const coverId = lookCoverImageId(look.id);
  return {
    ...look,
    coverUri: look.coverUri ? stripHeavyUris(look.coverUri, coverId) : '',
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
  const coverUri = resolvedLookCoverUri(look);
  return {
    ...look,
    coverUri,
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

function outfitsNeedRetag(outfits: UploadedOutfit[]) {
  return outfits.some(
    (outfit) =>
      outfit.analysisVersion !== ANALYSIS_VERSION ||
      outfit.pieces?.length !== 1 ||
      outfit.pieces[0]?.analysisVersion !== ANALYSIS_VERSION ||
      isFallbackItemLabel(outfit.pieces[0]?.label) ||
      !outfit.pieces[0]?.colorName,
  );
}

async function uploadOutfitForTagging(outfitId: string, uri: string) {
  const userId = useAuthStore.getState().userId;
  if (!userId) {
    throw new ItemTagError('Please sign in to upload clothing items.');
  }
  const remoteId = await remoteIdForLocal(userId, outfitId);
  const uploaded = await uploadUserImage({
    bucket: 'outfits',
    userId,
    localUri: uri,
    relativePath: `${remoteId}.jpg`,
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (!uploaded.ok) {
    throw new ItemTagError(uploaded.error || 'Could not upload this clothing item.');
  }
  return uploaded.data.path;
}

async function reanalyzeOutfits(outfits: UploadedOutfit[]): Promise<UploadedOutfit[]> {
  const next: UploadedOutfit[] = [];
  for (let index = 0; index < outfits.length; index += 1) {
    const outfit = outfits[index]!;
    const sourceUri = resolveOutfitRenderUri(outfit.id, outfit.uri) || outfit.uri;
    const alreadyTagged =
      outfit.analysisVersion === ANALYSIS_VERSION &&
      outfit.pieces?.length === 1 &&
      outfit.pieces[0]?.analysisVersion === ANALYSIS_VERSION &&
      !isFallbackItemLabel(outfit.pieces[0]?.label) &&
      Boolean(outfit.pieces[0]?.colorName);

    if (alreadyTagged) {
      const piece = outfit.pieces[0]!;
      next.push({
        ...outfit,
        uri: sourceUri,
        pieces: [
          {
            ...piece,
            imageUri: resolvePieceUri(piece, [{ ...outfit, uri: sourceUri }]) || sourceUri,
          },
        ],
        status: 'ready',
      });
      continue;
    }

    const imagePath = await uploadOutfitForTagging(outfit.id, sourceUri);
    const analysis = await analyzeOutfitPhotoAsync(outfit.id, sourceUri, index, imagePath);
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

async function snapshotPathsForLook(look: RemixLook) {
  const userId = useAuthStore.getState().userId;
  if (!userId) return [];
  const paths = new Map<string, string>();
  for (const piece of look.pieces ?? []) {
    const localId = piece.outfitId.startsWith('manual-') ? piece.id : piece.outfitId;
    const remoteId = await remoteIdForLocal(userId, localId);
    paths.set(piece.id, `${userId}/${remoteId}.jpg`);
  }
  return pieceSnapshotForLook(look, (piece) => paths.get(piece.id) ?? null).map((snap) => ({
    ...snap,
    bucket: snap.outfitId.startsWith('manual-') ? ('items' as const) : ('outfits' as const),
    imagePath: snap.outfitId.startsWith('manual-')
      ? `${userId}/${paths.get(snap.id)?.split('/').pop()}`
      : snap.imagePath,
  }));
}

async function saveGeneratedCover(lookId: string, coverUrl: string) {
  const coverId = lookCoverImageId(lookId);
  try {
    const stored = await saveWardrobeImage(coverId, coverUrl);
    return resolveOutfitRenderUri(coverId, stored) || coverUrl;
  } catch {
    return coverUrl;
  }
}

let remixGenerationLock: Promise<void> | null = null;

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
    colorName: item.colorName,
    pattern: item.pattern,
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

function closetItemToOutfit(item: WardrobeItem): UploadedOutfit {
  const occasion = (item.occasion || '').toLowerCase();
  const primaryOccasion: keyof OccasionAffinity = occasion.includes('work')
    ? 'Work'
    : occasion.includes('date')
      ? 'Date'
      : occasion.includes('weekend')
        ? 'Weekend'
        : 'Casual';
  const piece: AnalyzedPiece = {
    id: item.id,
    outfitId: item.outfitId || `manual-${item.id}`,
    imageUri: item.imageUri,
    category: item.category,
    label: item.label,
    color: item.color,
    colorName: item.colorName,
    pattern: item.pattern,
    style: (item.style as StyleFamily) || 'smart',
    focus: item.focus || 'center',
    occasions: { Casual: 0.9, Work: 0.8, Date: 0.7, Weekend: 0.9 },
    analysisVersion: ANALYSIS_VERSION,
  };
  return {
    id: piece.outfitId,
    uri: item.imageUri,
    createdAt: item.addedAt,
    status: 'ready',
    pieces: [piece],
    dominantColors: [item.color],
    primaryOccasion,
    style: piece.style,
    analysisVersion: ANALYSIS_VERSION,
  };
}

function completeOutfitsForLooks(outfits: UploadedOutfit[]): UploadedOutfit[] {
  return withAnalyses(outfits).filter((outfit) => Boolean(outfit.uri));
}

function sourceOutfitsForLooks(state: {
  outfits: UploadedOutfit[];
  closetItems: () => WardrobeItem[];
}): UploadedOutfit[] {
  const outfits = completeOutfitsForLooks(state.outfits);
  if (outfits.length) return outfits;
  return state.closetItems().filter((item) => Boolean(item.imageUri)).map(closetItemToOutfit);
}

function lookSourceCount(state: {
  outfits: UploadedOutfit[];
  closetItems: () => WardrobeItem[];
}) {
  if (state.outfits.length > 0) return state.outfits.length;
  return state.closetItems().length;
}

function looksAreMatched(
  looks: RemixLook[],
  outfits: UploadedOutfit[],
  deletedItemIds: string[] = [],
) {
  if (outfits.length < 1) return false;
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

async function generateLooksSequentially(
  get: () => WardrobeState,
  set: (partial: Partial<WardrobeState>) => void,
  limit: number,
) {
  const pending = get().remixLooks.filter((look) => !hasGeneratedCover(look));
  const batch = pending.slice(0, Math.max(0, limit));
  for (const look of batch) {
    const snapshot = await snapshotPathsForLook(look);
    const saved = await upsertPendingRemixLook(look, snapshot);
    if (!saved) {
      set({ remixError: 'Could not save this look to your account.' });
      continue;
    }
    const generated = await generateLookImage(look.id);
    if (!generated.ok) {
      set({ remixError: generated.error });
      if (!generated.error.toLowerCase().includes('try again')) break;
      continue;
    }
    const coverUri = await saveGeneratedCover(look.id, generated.coverUrl);
    set({
      remixLooks: get().remixLooks.map((row) =>
        row.id === look.id ? { ...row, coverUri } : row,
      ),
      remixError: null,
    });
  }
}

async function buildLooksFromState(
  get: () => WardrobeState,
  set: (partial: Partial<WardrobeState>) => void,
  waitMs: number,
) {
  if (remixGenerationLock) {
    await remixGenerationLock;
    return;
  }

  const run = (async () => {
    const fromUploads = get().outfits.length > 0;
    if (lookSourceCount(get()) < FIRST_UPLOAD_TARGET) return;
    set({ remixStatus: 'generating', remixError: null });
    if (
      !get().remixLooks.some(
        (look) => look.matchVersion === REMIX_MATCH_VERSION && hasGeneratedCover(look),
      )
    ) {
      await clearRemoteRemixLooks();
    }
    await delay(waitMs);
    const deleted = new Set(get().deletedItemIds);
    const current = fromUploads
      ? completeOutfitsForLooks(get().outfits)
      : sourceOutfitsForLooks(get());

    let analyzed = current;
    try {
      analyzed =
        fromUploads && outfitsNeedRetag(current)
          ? await reanalyzeOutfits(current)
          : withAnalyses(current);
    } catch (error) {
      const message =
        error instanceof ItemTagError
          ? error.message
          : 'Could not tag your clothing items.';
      set({ remixStatus: 'locked', remixError: message });
      return;
    }

    const outfitsForRemix = outfitsWithoutDeleted(analyzed, deleted);
    const extras = fromUploads
      ? manualAsPieces(get().manualItems.filter((item) => !deleted.has(item.id)))
      : [];
    const previousCovers = new Map(
      get()
        .remixLooks.filter((look) => look.matchVersion === REMIX_MATCH_VERSION && hasGeneratedCover(look))
        .map((look) => [look.id, resolvedLookCoverUri(look)]),
    );
    const generated = generateRemixLooks(
      outfitsForRemix,
      extras,
      readStylePrefs(),
    ).map((look) => ({
      ...restoreLookImageUris(look, analyzed),
      coverUri: previousCovers.get(look.id) || '',
    }));

    if (!generated.length) {
      set({
        outfits: fromUploads ? analyzed : get().outfits,
        remixLooks: [],
        remixStatus: 'locked',
        remixError:
          'These items cannot make a wearable outfit yet. Add tops, bottoms, and shoes.',
      });
      return;
    }

    const purged = purgeSavedForDeleted(
      get().savedLookIds,
      get().savedSnapshots,
      generated,
      deleted,
    );
    set({
      outfits: fromUploads ? analyzed : get().outfits,
      remixLooks: generated,
      savedLookIds: purged.savedLookIds,
      savedSnapshots: purged.savedSnapshots,
    });

    if (fromUploads) {
      for (const outfit of analyzed) {
        void syncOutfitUploadToCloud(outfit);
        for (const piece of outfit.pieces ?? []) {
          void syncWardrobeItemToCloud(pieceToWardrobeItem(piece, outfit.createdAt), 'upload');
        }
      }
    }

    const accepted = get().lookReviewAccepted;
    const missing = generated.filter((look) => !hasGeneratedCover(look)).length;
    const limit = accepted ? missing : Math.min(1, missing);
    if (limit > 0) {
      await generateLooksSequentially(get, set, limit);
    }

    const readyLooks = get().remixLooks.filter((look) => hasGeneratedCover(look));
    const stillMissing = get().remixLooks.some((look) => !hasGeneratedCover(look));
    if (!readyLooks.length) {
      set({
        remixStatus: 'locked',
        remixError: get().remixError || 'Could not generate the first look.',
      });
      return;
    }

    set({
      remixStatus: stillMissing && !get().lookReviewAccepted ? 'review' : stillMissing ? 'generating' : 'ready',
    });

    if (get().lookReviewAccepted && stillMissing) {
      await generateLooksSequentially(get, set, get().remixLooks.length);
      const done = get().remixLooks.every((look) => hasGeneratedCover(look));
      set({
        remixStatus: done ? 'ready' : 'review',
        remixError: done ? null : get().remixError || 'Some looks could not be generated.',
      });
    }
  })();

  remixGenerationLock = run;
  try {
    await run;
  } finally {
    remixGenerationLock = null;
  }
}

/**
 * Rebuild Looks from the current closet tags without re-running crop analysis.
 * Used after user edits (label/category/colour) so custom tags are not wiped.
 */
async function refreshRemixPreservingPieces(
  get: () => WardrobeState,
  set: (partial: Partial<WardrobeState>) => void,
) {
  const fromUploads = get().outfits.length > 0;
  const outfits = fromUploads
    ? completeOutfitsForLooks(get().outfits)
    : sourceOutfitsForLooks(get());
  if (lookSourceCount(get()) < FIRST_UPLOAD_TARGET) return;
  const deleted = new Set(get().deletedItemIds);
  const outfitsForRemix = outfitsWithoutDeleted(outfits, deleted);
  const extras = fromUploads
    ? manualAsPieces(get().manualItems.filter((item) => !deleted.has(item.id)))
    : [];
  const generated = generateRemixLooks(
    outfitsForRemix,
    extras,
    readStylePrefs(),
  ).map((look) => restoreLookImageUris(look, outfits));
  const previousCovers = new Map(
    get().remixLooks.map((look) => [look.id, look.coverUri || '']),
  );
  const remixLooks = generated.map((look) => ({
    ...look,
    coverUri: previousCovers.get(look.id) || '',
  }));
  const purged = purgeSavedForDeleted(
    get().savedLookIds,
    get().savedSnapshots,
    remixLooks,
    deleted,
  );
  set({
    remixLooks,
    savedLookIds: purged.savedLookIds,
    savedSnapshots: purged.savedSnapshots,
    lookReviewAccepted: false,
  });
  await buildLooksFromState(get, set, 0);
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
      remixError: null,
      lookReviewAccepted: false,
      hasHydrated: false,
      deletedItemIds: [],
      manualItems: [],
      ownerUserId: null,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      uploadedCount: () => lookSourceCount(get()),

      remainingUploads: () => Math.max(0, FIRST_UPLOAD_TARGET - get().uploadedCount()),

      isWardrobeReady: () =>
        get().uploadedCount() >= FIRST_UPLOAD_TARGET && get().remixStatus === 'ready',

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

      lookOutfits: () => sourceOutfitsForLooks(get()),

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
        const analysis = useOnboardingStore.getState().analysis;
        const palette =
          analysis?.best_colors?.map((c) => ({ name: c.name, hex: c.hex })) ?? [];
        const gapsCount = computeWardrobeGaps(items, palette, 3).length;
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
        let analysis;
        try {
          const imagePath = await uploadOutfitForTagging(id, renderUri);
          analysis = await analyzeOutfitPhotoAsync(id, renderUri, index, imagePath);
        } catch (error) {
          void deleteWardrobeImage(id);
          throw error;
        }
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
        void syncOutfitUploadToCloud(outfit);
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
        void deleteOutfitUploadRemote(id);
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
        if (get().uploadedCount() >= FIRST_UPLOAD_TARGET) {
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
        void refreshRemixPreservingPieces(get, set);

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
        if (get().uploadedCount() >= FIRST_UPLOAD_TARGET) {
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
        if (get().uploadedCount() >= FIRST_UPLOAD_TARGET) {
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
        const outfits = get().outfits.length
          ? completeOutfitsForLooks(get().outfits)
          : sourceOutfitsForLooks(get());
        if (get().uploadedCount() < FIRST_UPLOAD_TARGET) return;
        if (
          looksAreMatched(get().remixLooks, outfits, get().deletedItemIds) &&
          get().remixLooks.every((look) => hasGeneratedCover(look))
        ) {
          if (get().remixStatus !== 'ready') {
            set({
              remixStatus: 'ready',
              ...(get().outfits.length ? { outfits } : {}),
            });
          }
          return;
        }
        if (get().remixStatus === 'review' && !get().lookReviewAccepted) return;
        await buildLooksFromState(get, set, 1200);
      },

      rebuildRemixLooks: async () => {
        if (get().uploadedCount() < FIRST_UPLOAD_TARGET) return;
        set({ remixLooks: [], lookReviewAccepted: false, remixError: null });
        await clearRemoteRemixLooks();
        await buildLooksFromState(get, set, 600);
      },

      acceptFirstLookAndGenerateRest: async () => {
        set({ lookReviewAccepted: true, remixError: null });
        await buildLooksFromState(get, set, 0);
      },

      restoreRemoteRemixLooks: async () => {
        if (get().remixLooks.some((look) => hasGeneratedCover(look))) return;
        const remote = await fetchRemoteRemixLooks();
        if (!remote.length) return;
        const outfits = get().outfits;
        const restored: RemixLook[] = [];
        for (const look of remote) {
          const coverUri = look.coverUri
            ? await saveGeneratedCover(look.id, look.coverUri)
            : '';
          restored.push({
            ...restoreLookImageUris({ ...look, coverUri }, outfits),
            coverUri,
          });
        }
        const ready = restored.filter((look) => hasGeneratedCover(look));
        if (!ready.length) return;
        set({
          remixLooks: restored,
          lookReviewAccepted: restored.every((look) => hasGeneratedCover(look)),
          remixStatus: restored.every((look) => hasGeneratedCover(look)) ? 'ready' : 'review',
          remixError: null,
        });
      },

      ensureRemixLooks: async () => {
        if (!get().hasHydrated) return;
        if (get().uploadedCount() < FIRST_UPLOAD_TARGET) return;
        if (get().remixStatus === 'review' && !get().lookReviewAccepted) return;
        const outfits = get().outfits.length
          ? completeOutfitsForLooks(get().outfits)
          : sourceOutfitsForLooks(get());
        if (
          looksAreMatched(get().remixLooks, outfits, get().deletedItemIds) &&
          get().remixLooks.every((look) => hasGeneratedCover(look)) &&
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
          void deleteOutfitUploadRemote(outfit.id);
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
          remixError: null,
          lookReviewAccepted: false,
          deletedItemIds: [],
          manualItems: [],
          ownerUserId: get().ownerUserId,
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
        lookReviewAccepted: state.lookReviewAccepted,
        deletedItemIds: state.deletedItemIds,
        ownerUserId: state.ownerUserId,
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
            ...(current.remixLooks ?? []).map((look) => ({
              id: lookCoverImageId(look.id),
              uri: look.coverUri || wardrobeImageRef(lookCoverImageId(look.id)),
            })),
          ]);
          // Cap at the complete-outfit target — trim extras from earlier builds.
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
          if (useWardrobeStore.getState().uploadedCount() < FIRST_UPLOAD_TARGET) return;

          const needsRetag = outfits.length > 0 && outfitsNeedRetag(outfits);
          const restored = (current.remixLooks ?? []).map((look) =>
            restoreLookImageUris(look as RemixLook, outfits),
          );
          useWardrobeStore.setState({ remixLooks: restored });

          const needsLooks =
            current.remixStatus === 'generating' ||
            needsRetag ||
            !restored.some((look) => hasGeneratedCover(look)) ||
            (current.lookReviewAccepted &&
              restored.some((look) => !hasGeneratedCover(look)));

          if (needsLooks) {
            await useWardrobeStore.getState().ensureRemixLooks();
          }
        })();
      },
    },
  ),
);
