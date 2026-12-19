import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  isWardrobeImageRef,
  outfitIdFromImageRef,
  resolveUserImage,
} from '@/lib/wardrobe-image-store';

export const STORAGE_BUCKETS = ['avatars', 'faces', 'outfits', 'items'] as const;
export type StorageBucket = (typeof STORAGE_BUCKETS)[number];

export type StorageResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function notConfigured(): StorageResult<never> {
  return {
    ok: false,
    error: 'Supabase is not configured. Check your .env keys and restart Expo.',
  };
}

/** Object path: `<userId>/<...parts>` — must match Storage RLS folder rule. */
export function userObjectPath(userId: string, ...parts: string[]) {
  const cleaned = parts
    .flatMap((part) => part.split('/'))
    .map((segment) => segment.trim())
    .filter(Boolean);
  return [userId, ...cleaned].join('/');
}

export function guessImageContentType(uriOrName: string): string {
  const lower = uriOrName.split('?')[0]?.toLowerCase() ?? '';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'image/heic';
  return 'image/jpeg';
}

function base64ToBytes(base64: string): Uint8Array {
  const cleaned = base64.includes(',') ? base64.split(',')[1]! : base64;
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const sanitized = cleaned.replace(/[^A-Za-z0-9+/=]/g, '');
  const output: number[] = [];
  for (let i = 0; i < sanitized.length; i += 4) {
    const a = alphabet.indexOf(sanitized[i]!);
    const b = alphabet.indexOf(sanitized[i + 1]!);
    const c = sanitized[i + 2] === '=' ? -1 : alphabet.indexOf(sanitized[i + 2]!);
    const d = sanitized[i + 3] === '=' ? -1 : alphabet.indexOf(sanitized[i + 3]!);
    output.push((a << 2) | (b >> 4));
    if (c >= 0) output.push(((b & 15) << 4) | (c >> 2));
    if (d >= 0) output.push(((c & 3) << 6) | d);
  }
  return new Uint8Array(output);
}

function resolveReadableUri(uri: string): string {
  if (!isWardrobeImageRef(uri)) return uri;
  const resolved = resolveUserImage(outfitIdFromImageRef(uri));
  if (!resolved) {
    throw new Error('Could not read the local image file.');
  }
  return resolved;
}

function uriCandidates(uri: string): string[] {
  const out: string[] = [];
  const add = (value: string | null | undefined) => {
    if (!value) return;
    if (!out.includes(value)) out.push(value);
  };

  add(uri);
  try {
    add(decodeURIComponent(uri));
  } catch {
    // keep original
  }
  if (uri.startsWith('/') && !uri.startsWith('file:')) {
    add(`file://${uri}`);
  }
  if (uri.startsWith('file:/') && !uri.startsWith('file://')) {
    add(uri.replace('file:/', 'file:///'));
  }
  return out;
}

async function readWithFetch(uri: string): Promise<Uint8Array> {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error('Could not read the local image file.');
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length) {
    throw new Error('Could not read the local image file.');
  }
  return bytes;
}

async function readWithNewFileApi(uri: string): Promise<Uint8Array> {
  const file = new File(uri);
  const bytes = await file.bytes();
  if (!bytes.length) {
    throw new Error('Could not read the local image file.');
  }
  return bytes;
}

async function copyToCache(uri: string): Promise<string> {
  const dest = new File(Paths.cache, `upload-${Date.now()}.jpg`);
  await FileSystem.copyAsync({ from: uri, to: dest.uri });
  return dest.uri;
}

async function readWithLegacyBase64(uri: string): Promise<Uint8Array> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (!base64) {
    throw new Error('Could not read the local image file.');
  }
  const bytes = base64ToBytes(base64);
  if (!bytes.length) {
    throw new Error('Could not read the local image file.');
  }
  return bytes;
}

async function readNativeCandidate(uri: string): Promise<Uint8Array> {
  try {
    return await readWithNewFileApi(uri);
  } catch {
    // Camera / content URIs often need a cache copy before a direct read.
  }

  try {
    const cached = await copyToCache(uri);
    try {
      return await readWithNewFileApi(cached);
    } catch {
      return await readWithLegacyBase64(cached);
    }
  } catch {
    // Fall through to a direct legacy read.
  }

  return readWithLegacyBase64(uri);
}

/**
 * Read a local photo into bytes.
 * Android `fetch(file://)` often fails; Expo File APIs are the reliable native path.
 */
export async function readLocalUri(uri: string): Promise<Uint8Array> {
  const resolved = resolveReadableUri(uri);

  if (
    resolved.startsWith('http://') ||
    resolved.startsWith('https://') ||
    resolved.startsWith('blob:') ||
    resolved.startsWith('data:')
  ) {
    return readWithFetch(resolved);
  }

  if (Platform.OS !== 'web') {
    let lastError: unknown;
    for (const candidate of uriCandidates(resolved)) {
      try {
        return await readNativeCandidate(candidate);
      } catch (error) {
        lastError = error;
      }
    }
    if (__DEV__ && lastError) {
      console.warn('[storage] native read failed', resolved, lastError);
    }
  }

  return readWithFetch(resolved);
}

export type UploadUserImageInput = {
  bucket: StorageBucket;
  userId: string;
  /** Local file:// or content:// (or blob:) URI from camera / picker. */
  localUri: string;
  /** Extra local URIs to try if the first path cannot be read. */
  fallbackUris?: (string | null | undefined)[];
  /** Path under the user folder, e.g. `profile.jpg` or `wardrobe/abc.jpg`. */
  relativePath: string;
  contentType?: string;
  upsert?: boolean;
};

/**
 * Upload an image into a private bucket under `<userId>/...`.
 * Returns the storage object path (not a public URL).
 */
export async function uploadUserImage(
  input: UploadUserImageInput,
): Promise<StorageResult<{ path: string; bucket: StorageBucket }>> {
  if (!isSupabaseConfigured()) return notConfigured();

  const path = userObjectPath(input.userId, input.relativePath);
  const contentType = input.contentType ?? guessImageContentType(input.localUri || input.relativePath);
  const uris = [input.localUri, ...(input.fallbackUris ?? [])].filter(
    (value, index, all): value is string => Boolean(value) && all.indexOf(value) === index,
  );

  try {
    let body: Uint8Array | null = null;
    let lastError: unknown;
    for (const uri of uris) {
      try {
        body = await readLocalUri(uri);
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!body) {
      throw lastError instanceof Error
        ? lastError
        : new Error('Could not read the local image file.');
    }

    const { error } = await supabase.storage.from(input.bucket).upload(path, body, {
      contentType,
      upsert: input.upsert ?? true,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true, data: { path, bucket: input.bucket } };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'Upload failed. Please try again.',
    };
  }
}

/** Time-limited URL for displaying a private object in Image components. */
export async function createSignedImageUrl(
  bucket: StorageBucket,
  path: string,
  expiresInSeconds = 60 * 60,
): Promise<StorageResult<{ signedUrl: string }>> {
  if (!isSupabaseConfigured()) return notConfigured();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return { ok: false, error: error?.message ?? 'Could not create signed URL.' };
  }

  return { ok: true, data: { signedUrl: data.signedUrl } };
}

export async function removeUserImage(
  bucket: StorageBucket,
  path: string,
): Promise<StorageResult> {
  if (!isSupabaseConfigured()) return notConfigured();

  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: undefined };
}
