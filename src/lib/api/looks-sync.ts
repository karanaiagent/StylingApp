import { createSignedImageUrl } from '@/lib/api/storage';
import type { Database, Json } from '@/lib/database.types';
import { REMIX_MATCH_VERSION } from '@/lib/constants';
import type { RemixLook, RemixLookPiece } from '@/lib/remix-engine';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';

type LookRow = Database['public']['Tables']['looks']['Row'];

export type LookPieceSnapshot = {
  id: string;
  outfitId: string;
  category: string;
  label: string;
  color: string;
  colorName?: string;
  pattern?: string;
  imagePath: string;
  bucket: 'outfits' | 'items';
};

function currentUserId() {
  return useAuthStore.getState().userId;
}

function logSyncError(scope: string, error: unknown) {
  if (!__DEV__) return;
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message?: string }).message)
      : error instanceof Error
        ? error.message
        : String(error);
  console.warn(`[sync] ${scope}:`, message);
}

export function pieceSnapshotForLook(
  look: RemixLook,
  imagePathForPiece: (piece: RemixLookPiece) => string | null,
): LookPieceSnapshot[] {
  return (look.pieces ?? []).flatMap((piece) => {
    const imagePath = imagePathForPiece(piece);
    if (!imagePath) return [];
    return [
      {
        id: piece.id,
        outfitId: piece.outfitId,
        category: piece.category,
        label: piece.label,
        color: piece.colorName || piece.color,
        colorName: piece.colorName || piece.color,
        pattern: piece.pattern,
        imagePath,
        bucket: 'outfits' as const,
      },
    ];
  });
}

export async function upsertPendingRemixLook(
  look: RemixLook,
  pieces: LookPieceSnapshot[],
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const userId = currentUserId();
  if (!userId || pieces.length < 2) return false;

  const { error } = await supabase.from('looks').upsert(
    {
      user_id: userId,
      local_id: look.id,
      title: look.title,
      occasion: look.occasion,
      reason: look.description,
      description: look.description,
      short_items_line: look.shortItemsLine,
      source: 'remix',
      status: 'suggested',
      generation_status: 'pending',
      match_version: REMIX_MATCH_VERSION,
      piece_snapshot: pieces as unknown as Json,
    },
    { onConflict: 'user_id,local_id' },
  );

  if (error) {
    logSyncError('looks upsert', error);
    return false;
  }
  return true;
}

export async function fetchRemoteRemixLooks(): Promise<RemixLook[]> {
  if (!isSupabaseConfigured()) return [];
  const userId = currentUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from('looks')
    .select('*')
    .eq('user_id', userId)
    .eq('source', 'remix')
    .eq('match_version', REMIX_MATCH_VERSION)
    .order('created_at', { ascending: true });

  if (error) {
    logSyncError('looks fetch', error);
    return [];
  }

  const rows = (data as LookRow[] | null) ?? [];
  const looks: RemixLook[] = [];

  for (const row of rows) {
    if (!row.local_id) continue;
    const snapshot = Array.isArray(row.piece_snapshot)
      ? (row.piece_snapshot as LookPieceSnapshot[])
      : [];
    const pieces: RemixLookPiece[] = snapshot.map((piece, index) => ({
      id: piece.id,
      outfitId: piece.outfitId,
      outfitIndex: index + 1,
      label: piece.label,
      category: piece.category as RemixLookPiece['category'],
      color: piece.color,
      colorName: piece.colorName || piece.color,
      pattern: piece.pattern,
      style: 'smart',
      imageUri: '',
      focus: 'center',
    }));

    let coverUri = '';
    if (row.cover_url) {
      const signed = await createSignedImageUrl('outfits', row.cover_url);
      if (signed.ok) coverUri = signed.data.signedUrl;
    }

    looks.push({
      id: row.local_id,
      title: row.title || 'Your look',
      shortItemsLine: row.short_items_line || '',
      description: row.description || row.reason || '',
      occasion: (row.occasion as RemixLook['occasion']) || 'Casual',
      pieces,
      sourceOutfitIds: Array.from(new Set(pieces.map((piece) => piece.outfitId))),
      coverUri,
      matchVersion: REMIX_MATCH_VERSION,
    });
  }

  return looks;
}

export async function clearRemoteRemixLooks(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const userId = currentUserId();
  if (!userId) return;
  const { error } = await supabase.from('looks').delete().eq('user_id', userId).eq('source', 'remix');
  if (error) logSyncError('looks clear', error);
}
