import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const DB_NAME = 'stylemuse-wardrobe-images';
const STORE_NAME = 'images';
const DB_VERSION = 1;

/** In-memory object/data URLs used for rendering (never written to AsyncStorage). */
const memoryUris = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

async function idbSet(key: string, blob: Blob) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    tx.objectStore(STORE_NAME).put(blob, key);
  });
  db.close();
}

async function idbGet(key: string): Promise<Blob | null> {
  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
  });
  db.close();
  return blob;
}

async function idbDelete(key: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
    tx.objectStore(STORE_NAME).delete(key);
  });
  db.close();
}

function revokeMemory(key: string) {
  const current = memoryUris.get(key);
  if (current?.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(current);
    } catch {
      // ignore
    }
  }
  memoryUris.delete(key);
}

export function getWardrobeImageUri(outfitId: string): string | undefined {
  return memoryUris.get(outfitId);
}

export function setWardrobeImageUri(outfitId: string, uri: string) {
  revokeMemory(outfitId);
  memoryUris.set(outfitId, uri);
}

export function clearWardrobeImageUri(outfitId: string) {
  revokeMemory(outfitId);
}

/** Stable marker stored in AsyncStorage instead of raw image bytes. */
export function wardrobeImageRef(outfitId: string) {
  return `wardrobe-img:${outfitId}`;
}

export function isWardrobeImageRef(uri: string | undefined | null) {
  return Boolean(uri && uri.startsWith('wardrobe-img:'));
}

export function outfitIdFromImageRef(uri: string) {
  return uri.replace(/^wardrobe-img:/, '');
}

/** Stable ids for non-closet photos that share this pipeline (P1-14). */
export const USER_IMAGE_IDS = {
  face: 'user-face',
  avatar: 'user-avatar',
  journalPhoto: (logId: string) => `journal-photo-${logId}`,
} as const;

/**
 * Copy a camera/gallery temp URI into durable wardrobe storage.
 * Returns the value to persist (native file path or `wardrobe-img:` ref).
 */
export async function persistUserImage(imageId: string, sourceUri: string) {
  return saveWardrobeImage(imageId, sourceUri);
}

/** Renderable URI for a persisted user/closet image id. */
export function resolveUserImage(imageId: string, storedUri?: string | null) {
  const resolved = resolveOutfitRenderUri(imageId, storedUri ?? undefined);
  if (resolved) return resolved;
  if (storedUri && !isWardrobeImageRef(storedUri) && !storedUri.startsWith('data:')) {
    return storedUri;
  }
  return undefined;
}

/**
 * What to write into AsyncStorage — never blob:/data: temp URIs.
 * Prefer an existing wardrobe-img ref or stable file/http path.
 */
export function toPersistableImageUri(uri: string | null | undefined, imageId: string) {
  if (!uri) return null;
  if (isWardrobeImageRef(uri)) return uri;
  if (uri.startsWith('data:') || uri.startsWith('blob:')) return wardrobeImageRef(imageId);
  if (
    uri.startsWith('file://') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('content://')
  ) {
    return uri;
  }
  return wardrobeImageRef(imageId);
}

function nativeWardrobePath(outfitId: string): string | null {
  const baseDir = FileSystem.documentDirectory;
  if (!baseDir) return null;
  return `${baseDir}wardrobe/${outfitId}.jpg`;
}

async function ensureNativeWardrobeDir() {
  const baseDir = FileSystem.documentDirectory;
  if (!baseDir) return null;
  const dir = `${baseDir}wardrobe`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  return dir;
}

/**
 * Persist image bytes off AsyncStorage:
 * - web → IndexedDB blob + in-memory object URL
 * - native → permanent file in documentDirectory/wardrobe (not temp camera/gallery URIs)
 */
export async function saveWardrobeImage(outfitId: string, sourceUri: string): Promise<string> {
  if (!sourceUri) return sourceUri;

  if (isWardrobeImageRef(sourceUri)) {
    const existing = getWardrobeImageUri(outfitId);
    if (existing) return existing;
    return sourceUri;
  }

  if (Platform.OS === 'web') {
    try {
      const response = await fetch(sourceUri);
      if (!response.ok) throw new Error(`Failed to fetch image (${response.status})`);
      const blob = await response.blob();
      const compressed = await compressBlob(blob);
      await idbSet(outfitId, compressed);
      const objectUrl = URL.createObjectURL(compressed);
      setWardrobeImageUri(outfitId, objectUrl);
      return wardrobeImageRef(outfitId);
    } catch {
      // Fall back to the source URI so demo/bundled assets still render.
      setWardrobeImageUri(outfitId, sourceUri);
      return sourceUri;
    }
  }

  // Native: always copy into a stable app document file so images survive reloads.
  const dest = nativeWardrobePath(outfitId);
  if (!dest) {
    setWardrobeImageUri(outfitId, sourceUri);
    return sourceUri;
  }

  // Already our permanent path.
  if (sourceUri === dest || sourceUri.replace(/\/$/, '') === dest) {
    setWardrobeImageUri(outfitId, dest);
    return dest;
  }

  try {
    await ensureNativeWardrobeDir();
    const existing = await FileSystem.getInfoAsync(dest);
    if (existing.exists) {
      await FileSystem.deleteAsync(dest, { idempotent: true });
    }

    if (sourceUri.startsWith('http://') || sourceUri.startsWith('https://')) {
      await FileSystem.downloadAsync(sourceUri, dest);
    } else {
      // file://, content://, ph://, Asset localUri, etc.
      await FileSystem.copyAsync({ from: sourceUri, to: dest });
    }

    const saved = await FileSystem.getInfoAsync(dest);
    if (!saved.exists) throw new Error('Wardrobe image was not written');

    setWardrobeImageUri(outfitId, dest);
    return dest;
  } catch {
    // Keep original URI for this session if copy fails.
    setWardrobeImageUri(outfitId, sourceUri);
    return sourceUri;
  }
}

/** Restore in-memory render URIs after AsyncStorage rehydrate. */
export async function hydrateWardrobeImages(
  outfits: { id: string; uri: string }[],
): Promise<Record<string, string>> {
  const resolved: Record<string, string> = {};

  for (const outfit of outfits) {
    if (getWardrobeImageUri(outfit.id)) {
      resolved[outfit.id] = getWardrobeImageUri(outfit.id)!;
      continue;
    }

    if (Platform.OS !== 'web') {
      const dest = nativeWardrobePath(outfit.id);
      if (dest) {
        try {
          const info = await FileSystem.getInfoAsync(dest);
          if (info.exists) {
            setWardrobeImageUri(outfit.id, dest);
            resolved[outfit.id] = dest;
            continue;
          }
        } catch {
          // continue
        }
      }

      // Recover file:// / http(s) paths that were persisted directly.
      if (
        outfit.uri &&
        !isWardrobeImageRef(outfit.uri) &&
        !outfit.uri.startsWith('data:') &&
        !outfit.uri.startsWith('blob:')
      ) {
        try {
          // Prefer copying into permanent storage when possible.
          const permanent = await saveWardrobeImage(outfit.id, outfit.uri);
          if (permanent && !isWardrobeImageRef(permanent)) {
            resolved[outfit.id] = permanent;
            continue;
          }
          setWardrobeImageUri(outfit.id, outfit.uri);
          resolved[outfit.id] = outfit.uri;
          continue;
        } catch {
          setWardrobeImageUri(outfit.id, outfit.uri);
          resolved[outfit.id] = outfit.uri;
          continue;
        }
      }
      continue;
    }

    // Web path
    if (isWardrobeImageRef(outfit.uri) || !outfit.uri) {
      const blob = await idbGet(outfit.id);
      if (blob) {
        const objectUrl = URL.createObjectURL(blob);
        setWardrobeImageUri(outfit.id, objectUrl);
        resolved[outfit.id] = objectUrl;
        continue;
      }
    }

    if (outfit.uri && !isWardrobeImageRef(outfit.uri) && !outfit.uri.startsWith('data:')) {
      setWardrobeImageUri(outfit.id, outfit.uri);
      resolved[outfit.id] = outfit.uri;
    }
  }

  return resolved;
}

export async function deleteWardrobeImage(outfitId: string) {
  clearWardrobeImageUri(outfitId);
  if (Platform.OS === 'web') {
    try {
      await idbDelete(outfitId);
    } catch {
      // ignore
    }
    return;
  }
  try {
    const dest = nativeWardrobePath(outfitId);
    if (!dest) return;
    const info = await FileSystem.getInfoAsync(dest);
    if (info.exists) await FileSystem.deleteAsync(dest, { idempotent: true });
  } catch {
    // ignore
  }
}

/** Wipe every saved wardrobe photo (IndexedDB / files + memory). */
export async function clearAllWardrobeImages() {
  for (const key of Array.from(memoryUris.keys())) {
    clearWardrobeImageUri(key);
  }

  if (Platform.OS === 'web') {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear failed'));
        tx.objectStore(STORE_NAME).clear();
      });
      db.close();
    } catch {
      // ignore
    }
    return;
  }

  try {
    const baseDir = FileSystem.documentDirectory;
    if (!baseDir) return;
    const dir = `${baseDir}wardrobe`;
    const info = await FileSystem.getInfoAsync(dir);
    if (info.exists) {
      await FileSystem.deleteAsync(dir, { idempotent: true });
    }
  } catch {
    // ignore
  }
}

export function resolveOutfitRenderUri(outfitId: string, storedUri?: string) {
  const memory = getWardrobeImageUri(outfitId);
  if (memory && !isWardrobeImageRef(memory)) return memory;

  if (storedUri && !isWardrobeImageRef(storedUri) && !storedUri.startsWith('data:')) {
    return storedUri;
  }

  // Native sync fallback — file may exist even before hydrate finishes mapping memory.
  if (Platform.OS !== 'web') {
    const dest = nativeWardrobePath(outfitId);
    if (dest && memoryUris.get(outfitId) === dest) return dest;
  }

  return undefined;
}

async function compressBlob(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return blob;
  }
  try {
    const bitmap = await createImageBitmap(blob);
    const maxEdge = 640;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return blob;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.7),
    );
    return compressed ?? blob;
  } catch {
    return blob;
  }
}
