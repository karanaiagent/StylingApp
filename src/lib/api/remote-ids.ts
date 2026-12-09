import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'stylemuse-remote-ids:';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function storageKey(userId: string) {
  return `${PREFIX}${userId}`;
}

export function newUuid(): string {
  const c = globalThis.crypto as { randomUUID?: () => string } | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function isUuid(value: string) {
  return UUID_RE.test(value);
}

async function readMap(userId: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeMap(userId: string, map: Record<string, string>) {
  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(map));
}

/** Stable UUID for a local wardrobe id (creates + caches on first use). */
export async function remoteIdForLocal(userId: string, localId: string): Promise<string> {
  if (isUuid(localId)) return localId;
  const map = await readMap(userId);
  const existing = map[localId];
  if (existing) return existing;
  const next = newUuid();
  map[localId] = next;
  await writeMap(userId, map);
  return next;
}

export async function rememberRemoteId(userId: string, localId: string, remoteId: string) {
  if (isUuid(localId) && localId === remoteId) return;
  const map = await readMap(userId);
  map[localId] = remoteId;
  await writeMap(userId, map);
}

export async function clearRemoteIds(userId: string) {
  await AsyncStorage.removeItem(storageKey(userId));
}
