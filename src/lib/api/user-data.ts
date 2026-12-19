import { deriveStyleArchetype } from '@/data/mock-style-profile';
import { createSignedImageUrl, uploadUserImage } from '@/lib/api/storage';
import { remoteIdForLocal } from '@/lib/api/remote-ids';
import type { Database, Json } from '@/lib/database.types';
import { analysisFromStyleRow } from '@/lib/restore-analysis';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { WardrobeItem } from '@/lib/wardrobe-items';
import { groupForCategory, pieceToWardrobeItem } from '@/lib/wardrobe-items';
import type { ColorFamily, PieceCategory, StyleFamily } from '@/lib/outfit-analysis';
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore, type OnboardingStep } from '@/stores/onboarding';
import {
  useNotificationsStore,
  type NotificationPrefs,
} from '@/stores/notifications';
import { useWardrobeStore, type UploadedOutfit } from '@/stores/wardrobe';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type StyleRow = Database['public']['Tables']['style_profile']['Row'];
type WardrobeRow = Database['public']['Tables']['wardrobe_items']['Row'];
type OutfitUploadRow = Database['public']['Tables']['outfit_uploads']['Row'];
type PrefsRow = Database['public']['Tables']['notification_prefs']['Row'];

function currentUserId() {
  return useAuthStore.getState().userId;
}

function logSyncError(scope: string, error: unknown) {
  if (!__DEV__) return;
  if (error && typeof error === 'object') {
    const e = error as { message?: string; code?: string; details?: string; hint?: string };
    console.warn(
      `[sync] ${scope}:`,
      e.message || 'unknown',
      e.code ? `(${e.code})` : '',
      e.hint || e.details || '',
    );
    return;
  }
  console.warn(`[sync] ${scope}:`, error instanceof Error ? error.message : String(error));
}

function prefsToRow(userId: string, prefs: NotificationPrefs) {
  return {
    user_id: userId,
    daily_look_time: prefs.dailyLookTime || '07:00',
    daily_look: prefs.dailyLookEnabled,
    weather: prefs.weatherBased,
    new_item: prefs.newItemAdded,
    gaps: prefs.wardrobeInsights,
    streak: prefs.styleStreak,
    price_drop: prefs.priceDrop,
    wishlist: prefs.wishlistUpdates,
    smart_buy: prefs.smartBuy,
    features: prefs.newFeatures,
    weekly_recap: prefs.weeklyRecap,
  };
}

function rowToPrefs(row: PrefsRow): NotificationPrefs {
  return {
    dailyLookEnabled: row.daily_look,
    dailyLookTime: row.daily_look_time || '07:00',
    weatherBased: row.weather,
    newItemAdded: row.new_item,
    wardrobeInsights: row.gaps,
    styleStreak: row.streak,
    priceDrop: row.price_drop,
    wishlistUpdates: row.wishlist,
    smartBuy: row.smart_buy,
    newFeatures: row.features,
    weeklyRecap: row.weekly_recap,
  };
}

function stylePayloadFromOnboarding(userId: string) {
  const onboarding = useOnboardingStore.getState();
  const analysis = onboarding.analysis;
  const measured = analysis?.measured;
  return {
    user_id: userId,
    // Never invent skin fields — only sync what a real scan produced.
    skin_tone: analysis?.skin_tone ?? null,
    undertone: analysis?.undertone ?? null,
    season_palette: analysis?.season_palette ?? null,
    best_colors: (analysis?.best_colors ?? []) as unknown as Json,
    avoid_colors: (analysis?.avoid_colors ?? []) as unknown as Json,
    best_metal: analysis?.best_metal?.name ?? null,
    body_shape: onboarding.bodyShape,
    dress_code: onboarding.dressCodes.join(',') || null,
    style_vibes: onboarding.styleVibes,
    stone_matches: (analysis?.stone_matches ?? []).map((s) => s.name),
    analysis: (analysis ?? null) as unknown as Json,
    ...(measured
      ? {
          skin_hex: measured.skin_hex,
          hair_hex: measured.hair_hex,
          eye_hex: measured.eye_hex,
          lab_l: measured.L,
          lab_a: measured.a,
          lab_b: measured.b,
          ita: measured.ita,
          hue: measured.hue,
          chroma: measured.chroma,
        }
      : analysis?.undertone_hex
        ? { skin_hex: analysis.undertone_hex }
        : {}),
    ...(typeof analysis?.confidence === 'number' ? { confidence: analysis.confidence } : {}),
    ...(analysis?.season_palette ? { season_key: analysis.season_palette } : {}),
    ...(typeof analysis?.scan_version === 'number' ? { scan_version: analysis.scan_version } : {}),
  };
}

const PRE_SCAN_STEPS = new Set<OnboardingStep>(['skin_intro', 'capture', 'review', 'analyzing']);

export async function syncProfileFromLocal(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const userId = currentUserId();
  if (!userId) return false;
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) return false;

  const auth = useAuthStore.getState();
  const onboarding = useOnboardingStore.getState();
  const location = onboarding.location;

  // Never store local device paths in avatar_url (Storage path / https only).
  const avatar = auth.avatarUri;
  const avatarUrl =
    avatar && (avatar.startsWith('http://') || avatar.startsWith('https://')) ? avatar : null;

  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      full_name: auth.fullName || '',
      email: auth.email || '',
      avatar_url: avatarUrl,
      city: location?.city ?? null,
      lat: location?.lat ?? null,
      lng: location?.lng ?? null,
      onboarding_step: onboarding.step,
    },
    { onConflict: 'id' },
  );
  if (error) {
    logSyncError('profiles upsert', error);
    return false;
  }
  return true;
}

export async function syncStyleProfileFromLocal(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const userId = currentUserId();
  if (!userId) return false;
  if (useWardrobeStore.getState().ownerUserId !== userId) return false;
  // Do not write leftover body/style prefs for an account that has not scanned.
  if (!useOnboardingStore.getState().analysis?.skin_tone) return false;

  // style_profile.user_id FK → profiles.id — profile row must exist first.
  const profileOk = await syncProfileFromLocal();
  if (!profileOk) return false;

  const payload = stylePayloadFromOnboarding(userId);
  const { error } = await supabase.from('style_profile').upsert(payload, {
    onConflict: 'user_id',
  });
  if (error) {
    logSyncError('style_profile upsert', error);
    return false;
  }
  if (__DEV__) console.log('[sync] style_profile upsert ok');
  return true;
}

/** Profile step + style DNA + location — call when onboarding completes or retakes. */
export async function syncOnboardingToCloud(): Promise<void> {
  await syncStyleProfileFromLocal();
}

export async function syncNotificationPrefsFromLocal(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;

  const prefs = useNotificationsStore.getState().prefs;
  const { error } = await supabase
    .from('notification_prefs')
    .upsert(prefsToRow(userId, prefs), { onConflict: 'user_id' });
  if (error) logSyncError('notification_prefs upsert', error);
}

async function maybeUploadItemImage(userId: string, remoteId: string, localUri: string) {
  if (!localUri || localUri.startsWith('http')) {
    return localUri.startsWith('http') ? localUri : null;
  }
  const uploaded = await uploadUserImage({
    bucket: 'items',
    userId,
    localUri,
    relativePath: `${remoteId}.jpg`,
    upsert: true,
  });
  if (!uploaded.ok) {
    logSyncError('wardrobe image upload', uploaded.error);
    return null;
  }
  return uploaded.data.path;
}

export async function syncWardrobeItemToCloud(
  item: WardrobeItem,
  source: 'upload' | 'manual' | 'purchase' = 'upload',
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) return;

  try {
    const remoteId = await remoteIdForLocal(userId, item.id);
    const imagePath = await maybeUploadItemImage(userId, remoteId, item.imageUri);

    const { error } = await supabase.from('wardrobe_items').upsert(
      {
        id: remoteId,
        user_id: userId,
        image_url: imagePath,
        category: item.category,
        subcategory: item.categoryPath || null,
        label: item.label,
        colors: item.colors?.length ? item.colors : item.color ? [item.color] : [],
        pattern: item.pattern || null,
        material: item.material || null,
        occasion: item.occasion ? [item.occasion] : [],
        source,
        worn_count: item.wornCount ?? 0,
        last_worn_at: item.lastWornAt,
        added_at: item.addedAt || new Date().toISOString(),
        deleted_at: null,
      },
      { onConflict: 'id' },
    );
    if (error) logSyncError('wardrobe_items upsert', error);
  } catch (e) {
    logSyncError('wardrobe_items', e);
  }
}

export async function softDeleteWardrobeItemRemote(localId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  try {
    const remoteId = await remoteIdForLocal(userId, localId);
    const { error } = await supabase
      .from('wardrobe_items')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', remoteId)
      .eq('user_id', userId);
    if (error) logSyncError('wardrobe soft delete', error);
  } catch (e) {
    logSyncError('wardrobe soft delete', e);
  }
}

export async function restoreWardrobeItemRemote(localId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  try {
    const remoteId = await remoteIdForLocal(userId, localId);
    const { error } = await supabase
      .from('wardrobe_items')
      .update({ deleted_at: null })
      .eq('id', remoteId)
      .eq('user_id', userId);
    if (error) logSyncError('wardrobe restore', error);
  } catch (e) {
    logSyncError('wardrobe restore', e);
  }
}

export async function hardDeleteWardrobeItemsRemote(localIds: string[]): Promise<void> {
  if (!isSupabaseConfigured() || !localIds.length) return;
  const userId = currentUserId();
  if (!userId) return;
  try {
    const remoteIds = await Promise.all(localIds.map((id) => remoteIdForLocal(userId, id)));
    const { error } = await supabase
      .from('wardrobe_items')
      .delete()
      .eq('user_id', userId)
      .in('id', remoteIds);
    if (error) logSyncError('wardrobe hard delete', error);
  } catch (e) {
    logSyncError('wardrobe hard delete', e);
  }
}

export async function pushLocalClosetToCloud(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) return;
  const items = useWardrobeStore.getState().closetItems();
  for (const item of items) {
    const isManual = item.outfitId.startsWith('manual-');
    await syncWardrobeItemToCloud(item, isManual ? 'manual' : 'upload');
  }
  await pushLocalOutfitsToCloud();
}

async function maybeUploadOutfitImage(userId: string, remoteId: string, localUri: string) {
  if (!localUri || localUri.startsWith('http')) {
    return localUri.startsWith('http') ? localUri : null;
  }
  const uploaded = await uploadUserImage({
    bucket: 'outfits',
    userId,
    localUri,
    relativePath: `${remoteId}.jpg`,
    upsert: true,
  });
  if (!uploaded.ok) {
    logSyncError('outfit image upload', uploaded.error);
    return null;
  }
  return uploaded.data.path;
}

function outfitAnalysisPayload(outfit: UploadedOutfit): Json {
  return {
    pieces: (outfit.pieces ?? []).map((piece) => ({
      id: piece.id,
      outfitId: piece.outfitId,
      category: piece.category,
      label: piece.label,
      color: piece.color,
      colorName: piece.colorName,
      pattern: piece.pattern,
      style: piece.style,
      focus: piece.focus,
      occasions: piece.occasions,
      analysisVersion: piece.analysisVersion ?? outfit.analysisVersion ?? null,
    })),
    dominantColors: outfit.dominantColors ?? [],
    primaryOccasion: outfit.primaryOccasion,
    style: outfit.style,
    analysisVersion: outfit.analysisVersion ?? null,
  };
}

export async function syncOutfitUploadToCloud(outfit: UploadedOutfit): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) return;

  try {
    const remoteId = await remoteIdForLocal(userId, outfit.id);
    const imagePath = await maybeUploadOutfitImage(userId, remoteId, outfit.uri);
    const { error } = await supabase.from('outfit_uploads').upsert(
      {
        id: remoteId,
        user_id: userId,
        local_id: outfit.id,
        image_url: imagePath,
        occasion: outfit.primaryOccasion,
        style: outfit.style,
        analysis: outfitAnalysisPayload(outfit),
      },
      { onConflict: 'id' },
    );
    if (error) logSyncError('outfit_uploads upsert', error);
  } catch (e) {
    logSyncError('outfit_uploads', e);
  }
}

async function removeAllUserBucketObjects(
  bucket: 'outfits' | 'items',
  userId: string,
): Promise<void> {
  const limit = 100;
  for (let page = 0; page < 50; page += 1) {
    const { data, error } = await supabase.storage.from(bucket).list(userId, {
      limit,
      offset: 0,
    });
    if (error) {
      logSyncError(`${bucket} list`, error);
      return;
    }
    const paths = (data ?? [])
      .map((file) => file.name)
      .filter(Boolean)
      .map((name) => `${userId}/${name}`);
    if (!paths.length) return;
    const removed = await supabase.storage.from(bucket).remove(paths);
    if (removed.error) {
      logSyncError(`${bucket} remove`, removed.error);
      return;
    }
    if ((data ?? []).length < limit) return;
  }
}

/** Delete every uploaded outfit/wardrobe image for the signed-in user. */
export async function clearRemoteWardrobeUploads(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  try {
    const outfits = await supabase.from('outfit_uploads').delete().eq('user_id', userId);
    if (outfits.error) logSyncError('outfit_uploads clear', outfits.error);
    const items = await supabase.from('wardrobe_items').delete().eq('user_id', userId);
    if (items.error) logSyncError('wardrobe_items clear', items.error);
    const looks = await supabase.from('looks').delete().eq('user_id', userId).eq('source', 'remix');
    if (looks.error) logSyncError('looks clear', looks.error);
    await removeAllUserBucketObjects('outfits', userId);
    await removeAllUserBucketObjects('items', userId);
  } catch (e) {
    logSyncError('wardrobe uploads clear', e);
  }
}

export async function deleteOutfitUploadRemote(localId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  try {
    const remoteId = await remoteIdForLocal(userId, localId);
    const { error } = await supabase
      .from('outfit_uploads')
      .delete()
      .eq('id', remoteId)
      .eq('user_id', userId);
    if (error) logSyncError('outfit_uploads delete', error);
  } catch (e) {
    logSyncError('outfit_uploads delete', e);
  }
}

export async function pushLocalOutfitsToCloud(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) return;
  for (const outfit of useWardrobeStore.getState().outfits) {
    await syncOutfitUploadToCloud(outfit);
  }
}

async function hydrateOutfitsFromRemote(rows: OutfitUploadRow[]) {
  if (!rows.length) return;
  if (useWardrobeStore.getState().outfits.length > 0) return;

  const { persistUserImage, resolveUserImage } = await import('@/lib/wardrobe-image-store');
  const { rememberRemoteId } = await import('@/lib/api/remote-ids');
  const userId = currentUserId();
  const outfits: UploadedOutfit[] = [];

  for (const row of rows) {
    if (userId) await rememberRemoteId(userId, row.local_id, row.id);
    let imageUri = row.image_url || '';
    if (imageUri && !imageUri.startsWith('http') && !imageUri.startsWith('file:')) {
      const signed = await createSignedImageUrl('outfits', imageUri);
      if (signed.ok) imageUri = signed.data.signedUrl;
    }
    if (imageUri) {
      try {
        const stored = await persistUserImage(row.local_id, imageUri);
        imageUri = resolveUserImage(row.local_id, stored) || imageUri;
      } catch {
        // keep signed URL for this session
      }
    }
    if (!imageUri) continue;

    const analysis = (row.analysis && typeof row.analysis === 'object' && !Array.isArray(row.analysis)
      ? row.analysis
      : {}) as {
      pieces?: UploadedOutfit['pieces'];
      dominantColors?: ColorFamily[];
      primaryOccasion?: UploadedOutfit['primaryOccasion'];
      style?: StyleFamily;
      analysisVersion?: number;
    };

    const pieces = (analysis.pieces ?? []).map((piece) => ({
      ...piece,
      outfitId: piece.outfitId || row.local_id,
      imageUri: piece.imageUri || imageUri,
      category: (piece.category as PieceCategory) || 'top',
      color: (piece.color as ColorFamily) || 'taupe',
      style: (piece.style as StyleFamily) || 'smart',
      focus: piece.focus || 'center',
      occasions: piece.occasions || { Casual: 0.9, Work: 0.8, Date: 0.7, Weekend: 0.9 },
    }));

    outfits.push({
      id: row.local_id,
      uri: imageUri,
      createdAt: row.created_at,
      status: 'ready',
      pieces,
      dominantColors: analysis.dominantColors ?? [],
      primaryOccasion: analysis.primaryOccasion || (row.occasion as UploadedOutfit['primaryOccasion']) || 'Casual',
      style: analysis.style || (row.style as StyleFamily) || 'smart',
      analysisVersion: analysis.analysisVersion,
    });
  }

  if (outfits.length) {
    useWardrobeStore.setState({ outfits });
  }
}

async function hydrateWardrobeFromRemote(rows: WardrobeRow[]) {
  if (!rows.length) return;
  const localCount = useWardrobeStore.getState().closetItems().length;
  if (localCount > 0) return;

  const { persistUserImage, resolveUserImage } = await import('@/lib/wardrobe-image-store');

  const items: WardrobeItem[] = [];
  for (const row of rows) {
    let imageUri = row.image_url || '';
    if (imageUri && !imageUri.startsWith('http') && !imageUri.startsWith('file:')) {
      const signed = await createSignedImageUrl('items', imageUri);
      if (signed.ok) imageUri = signed.data.signedUrl;
    }

    // Copy into durable local storage so signed URLs don't blank after expiry.
    if (imageUri) {
      try {
        const stored = await persistUserImage(row.id, imageUri);
        imageUri = resolveUserImage(row.id, stored) || imageUri;
      } catch {
        // keep signed / placeholder URI for this session
      }
    }

    const category = (row.category as PieceCategory) || 'top';
    const color = (row.colors?.[0] as WardrobeItem['color']) || 'taupe';
    const piece = {
      id: row.id,
      outfitId: `manual-${row.id}`,
      imageUri: imageUri || 'https://placehold.co/400x500/png',
      category,
      label: row.label || category,
      color,
      colorName: row.colors?.[0] || color,
      pattern: row.pattern || undefined,
      style: 'smart' as const,
      focus: 'center' as const,
      occasions: { Casual: 0.9, Work: 0.8, Date: 0.7, Weekend: 0.9 },
      analysisVersion: 1,
    };
    items.push(
      pieceToWardrobeItem(piece, row.added_at || row.created_at, {
        material: row.material || undefined,
        wornCount: row.worn_count,
        lastWornAt: row.last_worn_at,
        group: groupForCategory(category),
      }),
    );
  }

  if (items.length) {
    useWardrobeStore.setState({ manualItems: items, deletedItemIds: [] });
  }
}

/**
 * Pull cloud rows into local stores after auth session is ready.
 * Prefer remote when local closet is empty; always refresh profile / DNA / prefs.
 */
function isBrandNewProfile(createdAt: string | null | undefined) {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return false;
  return Date.now() - created < 48 * 60 * 60 * 1000;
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

async function waitForLocalUserStores(): Promise<void> {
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

export function markLocalDataOwner(userId: string) {
  useWardrobeStore.setState({ ownerUserId: userId });
}

function itemPredatesProfile(addedAt: string | undefined, profileCreatedAt: string | undefined) {
  if (!addedAt || !profileCreatedAt) return false;
  const added = Date.parse(addedAt);
  const created = Date.parse(profileCreatedAt);
  if (!Number.isFinite(added) || !Number.isFinite(created)) return false;
  return added < created - 60_000;
}

function ensureLocalDataForUser(userId: string) {
  const owner = useWardrobeStore.getState().ownerUserId;
  if (owner !== userId) {
    useWardrobeStore.getState().resetWardrobeBuild();
    useOnboardingStore.getState().reset();
    useWardrobeStore.setState({ ownerUserId: userId });
  }
}

export async function hydrateUserDataFromRemote(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;

  try {
    await waitForLocalUserStores();
    ensureLocalDataForUser(userId);

    const [profileRes, styleRes, prefsRes, wardrobeRes, outfitsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('style_profile').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('notification_prefs').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('wardrobe_items')
        .select('*')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('added_at', { ascending: false }),
      supabase
        .from('outfit_uploads')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
    ]);

    if (profileRes.error) logSyncError('hydrate profiles', profileRes.error);
    if (styleRes.error) logSyncError('hydrate style_profile', styleRes.error);
    if (prefsRes.error) logSyncError('hydrate prefs', prefsRes.error);
    if (wardrobeRes.error) logSyncError('hydrate wardrobe', wardrobeRes.error);
    if (outfitsRes.error) logSyncError('hydrate outfits', outfitsRes.error);

    const profile = profileRes.data as ProfileRow | null;
    const wardrobeRows = ((wardrobeRes.data as WardrobeRow[] | null) ?? []).filter(
      (row) => !itemPredatesProfile(row.added_at, profile?.created_at),
    );
    const localItems = useWardrobeStore.getState().closetItems();
    const hasForeignLocalItems = localItems.some((item) =>
      itemPredatesProfile(item.addedAt, profile?.created_at),
    );
    const onboarding = useOnboardingStore.getState();
    const style = styleRes.data as StyleRow | null;
    const leftoverPrefs = Boolean(
      onboarding.bodyShape || onboarding.styleVibes.length || onboarding.dressCodes.length,
    );
    // Brand-new accounts must not inherit another person's body/style answers.
    // Keep an in-progress scan that already produced analysis for this session.
    const hasForeignOnboarding =
      isBrandNewProfile(profile?.created_at) &&
      !style?.skin_tone &&
      leftoverPrefs &&
      !onboarding.analysis?.skin_tone;

    if (hasForeignLocalItems || hasForeignOnboarding) {
      const { clearUserScopedData } = await import('@/lib/session');
      clearUserScopedData();
      useWardrobeStore.setState({ ownerUserId: userId });
    }

    if (profile) {
      useAuthStore.setState({
        fullName: profile.full_name || useAuthStore.getState().fullName,
        email: (profile.email || useAuthStore.getState().email).toLowerCase(),
        avatarUri: profile.avatar_url,
      });
      if (profile.city && profile.lat != null && profile.lng != null) {
        useOnboardingStore.setState({
          location: {
            city: profile.city,
            lat: profile.lat,
            lng: profile.lng,
          },
        });
      }
    }

    const restoredAnalysis = style?.skin_tone
      ? analysisFromStyleRow(style, useOnboardingStore.getState().analysis)
      : useOnboardingStore.getState().analysis;
    const restoredBody = style?.body_shape || useOnboardingStore.getState().bodyShape;
    const restoredDress = style?.dress_code
      ? style.dress_code.split(',').map((s) => s.trim()).filter(Boolean)
      : useOnboardingStore.getState().dressCodes;
    const restoredVibes =
      style?.style_vibes && style.style_vibes.length > 0
        ? style.style_vibes
        : useOnboardingStore.getState().styleVibes;
    const restoredArchetype =
      useOnboardingStore.getState().styleArchetype ||
      (restoredVibes.length ? deriveStyleArchetype(restoredVibes) : null);
    const dnaComplete = Boolean(
      restoredAnalysis?.skin_tone &&
        (restoredArchetype || (restoredBody && restoredDress.length && restoredVibes.length)),
    );

    if (style?.skin_tone || restoredAnalysis?.skin_tone) {
      useOnboardingStore.setState({
        analysis: restoredAnalysis,
        bodyShape: restoredBody,
        dressCodes: restoredDress,
        styleVibes: restoredVibes,
        styleArchetype: restoredArchetype,
      });
    }

    const localScan = useOnboardingStore.getState();
    if (localScan.scanMode !== 'retake') {
      const cloudStep = (profile?.onboarding_step as OnboardingStep | undefined) || localScan.step;
      let nextStep = cloudStep;
      if ((profile?.onboarding_step === 'done' || dnaComplete) && restoredAnalysis?.skin_tone) {
        nextStep = 'done';
      } else if (restoredAnalysis?.skin_tone && PRE_SCAN_STEPS.has(nextStep)) {
        // Scan already saved for this account — resume after the result, do not rescan.
        nextStep = 'result';
      } else if (
        !style?.skin_tone &&
        !restoredAnalysis?.skin_tone &&
        !PRE_SCAN_STEPS.has(nextStep) &&
        nextStep !== 'done'
      ) {
        nextStep = localScan.faceCaptureUri || localScan.faceUri ? 'review' : 'skin_intro';
      }
      useOnboardingStore.setState({ step: nextStep, scanMode: 'onboarding' });
    }

    const prefs = prefsRes.data as PrefsRow | null;
    if (prefs) {
      useNotificationsStore.setState({ prefs: rowToPrefs(prefs) });
      // Rebuild OS local schedules from cloud prefs after login.
      void useNotificationsStore.getState().syncSchedules();
    }

    const outfitRows = (outfitsRes.data as OutfitUploadRow[] | null) ?? [];
    const remoteWardrobeEmpty =
      !outfitsRes.error &&
      !wardrobeRes.error &&
      outfitRows.length === 0 &&
      wardrobeRows.length === 0;
    const localWardrobeCount =
      useWardrobeStore.getState().outfits.length +
      useWardrobeStore.getState().closetItems().length;

    // Cloud is empty after a full clear — drop the matching local copies instead of re-uploading them.
    if (remoteWardrobeEmpty && localWardrobeCount > 0) {
      useWardrobeStore.getState().resetWardrobeBuild();
      useWardrobeStore.setState({ ownerUserId: userId });
    } else {
      if (outfitRows.length && useWardrobeStore.getState().outfits.length === 0) {
        await hydrateOutfitsFromRemote(outfitRows);
      } else if (useWardrobeStore.getState().outfits.length > 0) {
        void pushLocalOutfitsToCloud();
      }

      const localAfterGuard = useWardrobeStore.getState().closetItems().length;
      if (wardrobeRows.length && localAfterGuard === 0) {
        await hydrateWardrobeFromRemote(wardrobeRows);
      } else if (
        localAfterGuard > 0 &&
        useWardrobeStore.getState().ownerUserId === userId &&
        !useWardrobeStore
          .getState()
          .closetItems()
          .some((item) => itemPredatesProfile(item.addedAt, profile?.created_at))
      ) {
        void pushLocalClosetToCloud();
      }
    }

    await useWardrobeStore.getState().restoreRemoteRemixLooks();

    markLocalDataOwner(userId);

    // Ensure profile exists first, then style DNA (FK), then prefs.
    const profileOk = await syncProfileFromLocal();
    if (
      profileOk &&
      (useOnboardingStore.getState().hasCompletedStyleDna() ||
        useOnboardingStore.getState().analysis?.skin_tone)
    ) {
      await syncStyleProfileFromLocal();
    }
    await syncNotificationPrefsFromLocal();

    try {
      const { syncDevicePushToken } = await import('@/lib/api/push-tokens');
      await syncDevicePushToken();
    } catch (e) {
      logSyncError('push token sync', e);
    }

    // Optional: replace local demo inbox when cloud has real rows.
    try {
      const { data: inbox, error: inboxErr } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (inboxErr) logSyncError('hydrate notifications', inboxErr);
      else if (inbox && inbox.length > 0) {
        const categoryMap = {
          look: 'Looks',
          shopping: 'Shopping',
          insight: 'Insight',
          streak: 'Insight',
          recap: 'Insight',
        } as const;
        useNotificationsStore.setState({
          items: inbox.map((row) => ({
            id: row.id,
            category: categoryMap[row.type] ?? 'Insight',
            title: row.title,
            body: row.body,
            createdAt: row.created_at,
            route: row.route ?? undefined,
            read: row.read,
          })),
        });
      }
    } catch (e) {
      logSyncError('hydrate notifications', e);
    }
  } catch (e) {
    logSyncError('hydrateUserDataFromRemote', e);
  }
}

let restoreInFlight: Promise<void> | null = null;

/** Bind local stores to the signed-in user and pull that account's cloud data. */
export async function restoreSignedInUser(): Promise<void> {
  if (restoreInFlight) return restoreInFlight;
  restoreInFlight = (async () => {
    const userId = useAuthStore.getState().userId;
    if (!userId) {
      useAuthStore.setState({ cloudReady: true });
      return;
    }
    useAuthStore.setState({ cloudReady: false });
    const { bindLocalDataToUser } = await import('@/lib/session');
    await bindLocalDataToUser(userId);
    await hydrateUserDataFromRemote();
    useAuthStore.setState({ cloudReady: true });
  })().finally(() => {
    restoreInFlight = null;
  });
  return restoreInFlight;
}

export async function waitForCloudReady(timeoutMs = 20000): Promise<void> {
  if (useAuthStore.getState().cloudReady) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve();
    }, timeoutMs);
    const unsub = useAuthStore.subscribe((state) => {
      if (!state.cloudReady) return;
      clearTimeout(timer);
      unsub();
      resolve();
    });
  });
}

export async function flushUserDataToCloud(): Promise<void> {
  await syncOnboardingToCloud();
  await pushLocalClosetToCloud();
  await pushLocalOutfitsToCloud();
  await syncNotificationPrefsFromLocal();
}
