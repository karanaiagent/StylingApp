import type { CompareSuggestion } from '@/data/mock-daily-log';
import type { DailyLook, WardrobeItem } from '@/data/mock-looks';
import { REMIX_MATCH_VERSION } from '@/lib/constants';
import type { RemixLook, RemixLookPiece, RemixOccasion } from '@/lib/remix-engine';

export type SavedLookKind = 'remix' | 'today' | 'journal';

/**
 * Lightweight snapshot so non-remix saves (Today outfit, Journal suggestion)
 * still appear in the single Saved Looks list.
 */
export type SavedLookSnapshot = {
  id: string;
  kind: SavedLookKind;
  title: string;
  shortItemsLine: string;
  description: string;
  occasion: RemixOccasion;
  pieces: RemixLookPiece[];
  sourceOutfitIds: string[];
  savedAt: string;
  logId?: string;
  remixId?: string;
};

const OCCASIONS: RemixOccasion[] = ['Casual', 'Work', 'Date', 'Weekend'];

export function asRemixOccasion(value?: string | null): RemixOccasion {
  if (!value) return 'Casual';
  const exact = OCCASIONS.find((row) => row.toLowerCase() === value.toLowerCase());
  if (exact) return exact;
  const lower = value.toLowerCase();
  if (lower.includes('work') || lower.includes('office') || lower.includes('interview')) {
    return 'Work';
  }
  if (lower.includes('date') || lower.includes('evening')) return 'Date';
  if (lower.includes('weekend') || lower.includes('travel')) return 'Weekend';
  return 'Casual';
}

/** One id space for hearts everywhere — remixes share the remix id. */
export function canonicalSaveIdForDailyLook(look: DailyLook): string {
  if (look.remixId) return look.remixId;
  if (look.displayMode === 'remix' && look.seedId) return look.seedId;
  if (look.id.startsWith('today-remix-')) {
    return look.id.slice('today-remix-'.length);
  }
  return look.id.startsWith('today-') ? look.id : `today-${look.seedId || look.id}`;
}

/** Map legacy look-store ids onto the shared wardrobe save list. */
export function migrateLegacySaveId(id: string): string {
  if (id.startsWith('today-remix-')) return id.slice('today-remix-'.length);
  return id;
}

function imageUriFromItem(item: WardrobeItem): string {
  const image = item.image as { uri?: string } | number | undefined;
  if (image && typeof image === 'object' && typeof image.uri === 'string') {
    return image.uri;
  }
  return '';
}

function piecesFromWardrobeItems(
  items: WardrobeItem[],
  fallbackOutfitId = 'closet',
): RemixLookPiece[] {
  return items.slice(0, 6).map((item, index) => ({
    id: item.id,
    outfitId: fallbackOutfitId,
    outfitIndex: index + 1,
    label: item.name,
    category: item.category as RemixLookPiece['category'],
    color: Array.isArray(item.colors) ? String(item.colors[0] ?? 'taupe') : 'taupe',
    style: 'casual',
    imageUri: imageUriFromItem(item),
    focus: 'center',
  }));
}

function shortLineFromPieces(pieces: RemixLookPiece[]) {
  const labels = pieces.map((p) => p.label.replace(/\s*#\d+\s*$/i, '').trim()).filter(Boolean);
  if (!labels.length) return 'From your wardrobe';
  if (labels.length === 1) return labels[0]!.toLowerCase();
  if (labels.length === 2) return `${labels[0]!.toLowerCase()} & ${labels[1]!.toLowerCase()}`;
  return `${labels[0]!.toLowerCase()} & ${labels[1]!.toLowerCase()}…`;
}

export function snapshotFromDailyLook(look: DailyLook): SavedLookSnapshot {
  const id = canonicalSaveIdForDailyLook(look);
  let pieces = piecesFromWardrobeItems(look.liveItems ?? [], look.seedId || 'today');
  if (!pieces.length && look.heroImageUri) {
    pieces = [
      {
        id: look.seedId || look.id,
        outfitId: look.seedId || look.id,
        outfitIndex: 1,
        label: look.title || 'Outfit',
        category: 'top',
        color: 'taupe',
        style: 'casual',
        imageUri: look.heroImageUri,
        focus: 'center',
      },
    ];
  }
  const isRemix = Boolean(look.remixId || look.displayMode === 'remix');
  return {
    id,
    kind: isRemix ? 'remix' : 'today',
    title: look.title || "Today's Look",
    shortItemsLine: shortLineFromPieces(pieces),
    description: look.stylingTip || look.advice || "Saved from Today's Look.",
    occasion: asRemixOccasion(look.occasion),
    pieces,
    sourceOutfitIds: Array.from(
      new Set(pieces.map((p) => p.outfitId).filter(Boolean)),
    ),
    savedAt: new Date().toISOString(),
    remixId: look.remixId,
  };
}

export function snapshotFromJournalSuggestion(
  logId: string,
  suggestion: CompareSuggestion,
  items: WardrobeItem[],
): SavedLookSnapshot {
  const id = `journal-${logId}`;
  const pieces = piecesFromWardrobeItems(items, `journal-${logId}`).map((piece) => {
    const fromSuggestion = suggestion.imagesById?.[piece.id];
    if (fromSuggestion && !piece.imageUri) {
      return { ...piece, imageUri: fromSuggestion };
    }
    if (fromSuggestion) return { ...piece, imageUri: fromSuggestion };
    return piece;
  });
  return {
    id,
    kind: 'journal',
    title: suggestion.title || 'Suggested Look',
    shortItemsLine: shortLineFromPieces(pieces),
    description: suggestion.subtitle || suggestion.description || 'Saved from Journal.',
    occasion: 'Casual',
    pieces,
    sourceOutfitIds: pieces.map((p) => p.outfitId),
    savedAt: new Date().toISOString(),
    logId,
  };
}

export function snapshotToRemixLook(snapshot: SavedLookSnapshot): RemixLook {
  return {
    id: snapshot.id,
    title: snapshot.title,
    shortItemsLine: snapshot.shortItemsLine,
    description: snapshot.description,
    occasion: snapshot.occasion,
    coverUri: snapshot.pieces[0]?.imageUri || '',
    pieces: snapshot.pieces,
    sourceOutfitIds: snapshot.sourceOutfitIds,
    matchVersion: REMIX_MATCH_VERSION,
  };
}

export function savedHref(snapshotOrRemixId: string, kind?: SavedLookKind, logId?: string) {
  if (kind === 'journal' || snapshotOrRemixId.startsWith('journal-')) {
    const id = logId || snapshotOrRemixId.replace(/^journal-/, '');
    return {
      pathname: '/journal/suggested' as const,
      params: { logId: id },
    };
  }
  if (kind === 'today' || snapshotOrRemixId.startsWith('today-')) {
    return { pathname: '/look/today' as const };
  }
  return { pathname: `/look/${snapshotOrRemixId}` as const };
}
