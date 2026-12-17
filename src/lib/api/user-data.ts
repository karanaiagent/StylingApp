import type { SkinAnalysisResult } from '@/data/mock-style-profile';
import { MOCK_SKIN_ANALYSIS } from '@/data/mock-style-profile';
import { createSignedImageUrl, uploadUserImage } from '@/lib/api/storage';
import { remoteIdForLocal } from '@/lib/api/remote-ids';
import type { Database, Json } from '@/lib/database.types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { WardrobeItem } from '@/lib/wardrobe-items';
import { groupForCategory, pieceToWardrobeItem } from '@/lib/wardrobe-items';
import type { PieceCategory } from '@/lib/outfit-analysis';
import { useAuthStore } from '@/stores/auth';
import { useOnboardingStore, type OnboardingStep } from '@/stores/onboarding';
import {
  useNotificationsStore,
  type NotificationPrefs,
} from '@/stores/notifications';
import { useWardrobeStore } from '@/stores/wardrobe';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type StyleRow = Database['public']['Tables']['style_profile']['Row'];
type WardrobeRow = Database['public']['Tables']['wardrobe_items']['Row'];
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
  const analysis = onboarding.analysis ?? MOCK_SKIN_ANALYSIS;
  return {
    user_id: userId,
    skin_tone: analysis.skin_tone,
    undertone: analysis.undertone,
    season_palette: analysis.season_palette,
    best_colors: analysis.best_colors as unknown as Json,
    avoid_colors: analysis.avoid_colors as unknown as Json,
    best_metal: analysis.best_metal?.name ?? null,
    body_shape: onboarding.bodyShape,
    dress_code: onboarding.dressCodes.join(',') || null,
    style_vibes: onboarding.styleVibes,
    stone_matches: (analysis.stone_matches ?? []).map((s) => s.name),
  };
}

function analysisFromStyleRow(row: StyleRow, previous: SkinAnalysisResult | null): SkinAnalysisResult {
  const base = previous ?? MOCK_SKIN_ANALYSIS;
  const bestColors = Array.isArray(row.best_colors) ? row.best_colors : base.best_colors;
  const avoidColors = Array.isArray(row.avoid_colors) ? row.avoid_colors : base.avoid_colors;
  return {
    ...base,
    skin_tone: row.skin_tone || base.skin_tone,
    undertone: (row.undertone as SkinAnalysisResult['undertone']) || base.undertone,
    season_palette: row.season_palette || base.season_palette,
    best_colors: bestColors as SkinAnalysisResult['best_colors'],
    avoid_colors: avoidColors as SkinAnalysisResult['avoid_colors'],
    best_metal: {
      ...base.best_metal,
      name: row.best_metal || base.best_metal.name,
    },
    stone_matches:
      row.stone_matches?.length > 0
        ? row.stone_matches.map((name, i) => ({
            name,
            hex: base.stone_matches[i]?.hex ?? '#C4A574',
          }))
        : base.stone_matches,
  };
}

export async function syncProfileFromLocal(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const userId = currentUserId();
  if (!userId) return false;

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
  const items = useWardrobeStore.getState().closetItems();
  for (const item of items) {
    const isManual = item.outfitId.startsWith('manual-');
    await syncWardrobeItemToCloud(item, isManual ? 'manual' : 'upload');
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
export async function hydrateUserDataFromRemote(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;

  try {
    const [profileRes, styleRes, prefsRes, wardrobeRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('style_profile').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('notification_prefs').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('wardrobe_items')
        .select('*')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('added_at', { ascending: false }),
    ]);

    if (profileRes.error) logSyncError('hydrate profiles', profileRes.error);
    if (styleRes.error) logSyncError('hydrate style_profile', styleRes.error);
    if (prefsRes.error) logSyncError('hydrate prefs', prefsRes.error);
    if (wardrobeRes.error) logSyncError('hydrate wardrobe', wardrobeRes.error);

    const profile = profileRes.data as ProfileRow | null;
    if (profile) {
      useAuthStore.setState({
        fullName: profile.full_name || useAuthStore.getState().fullName,
        email: (profile.email || useAuthStore.getState().email).toLowerCase(),
        avatarUri: profile.avatar_url ?? useAuthStore.getState().avatarUri,
      });
      const step = profile.onboarding_step as OnboardingStep;
      const patch: Partial<{
        step: OnboardingStep;
        location: {
          city: string;
          lat: number;
          lng: number;
        } | null;
      }> = {};
      if (step) patch.step = step;
      if (profile.city && profile.lat != null && profile.lng != null) {
        patch.location = {
          city: profile.city,
          lat: profile.lat,
          lng: profile.lng,
        };
      }
      if (Object.keys(patch).length) useOnboardingStore.setState(patch);
    }

    const style = styleRes.data as StyleRow | null;
    if (style?.skin_tone) {
      const previous = useOnboardingStore.getState().analysis;
      useOnboardingStore.setState({
        analysis: analysisFromStyleRow(style, previous),
        bodyShape: style.body_shape || useOnboardingStore.getState().bodyShape,
        dressCodes: style.dress_code
          ? style.dress_code.split(',').map((s) => s.trim()).filter(Boolean)
          : useOnboardingStore.getState().dressCodes,
        styleVibes:
          style.style_vibes?.length > 0
            ? style.style_vibes
            : useOnboardingStore.getState().styleVibes,
      });
    }

    const prefs = prefsRes.data as PrefsRow | null;
    if (prefs) {
      useNotificationsStore.setState({ prefs: rowToPrefs(prefs) });
      // Rebuild OS local schedules from cloud prefs after login.
      void useNotificationsStore.getState().syncSchedules();
    }

    const wardrobeRows = (wardrobeRes.data as WardrobeRow[] | null) ?? [];
    if (wardrobeRows.length && useWardrobeStore.getState().closetItems().length === 0) {
      await hydrateWardrobeFromRemote(wardrobeRows);
    } else if (useWardrobeStore.getState().closetItems().length > 0) {
      void pushLocalClosetToCloud();
    }

    // Ensure profile exists first, then style DNA (FK), then prefs.
    const profileOk = await syncProfileFromLocal();
    if (profileOk && useOnboardingStore.getState().hasCompletedStyleDna()) {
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
