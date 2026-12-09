import { isSupabaseConfigured, supabase } from '@/lib/supabase';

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

async function readLocalUri(uri: string): Promise<ArrayBuffer> {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error('Could not read the local image file.');
  }
  return response.arrayBuffer();
}

export type UploadUserImageInput = {
  bucket: StorageBucket;
  userId: string;
  /** Local file:// or content:// (or blob:) URI from camera / picker. */
  localUri: string;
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

  try {
    const body = await readLocalUri(input.localUri);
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
