/**
 * Lightweight stale-while-revalidate client cache for fast tab navigation
 * and reduced Firestore read usage. Never store mutable balances, live seat
 * occupancy, or security permissions here.
 */

interface CacheEntry<T> {
  value: T;
  savedAt: number;
  ttlMs: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const SESSION_PREFIX = 'fff_cache_v1:';
const MAX_SESSION_BYTES = 180_000;

function readSessionEntry<T>(key: string): CacheEntry<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      typeof parsed.ttlMs !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSessionEntry<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(entry);
    if (serialized.length > MAX_SESSION_BYTES) return;
    window.sessionStorage.setItem(SESSION_PREFIX + key, serialized);
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function getCachedValue<T>(
  key: string,
  options?: { allowStale?: boolean }
): T | null {
  const now = Date.now();
  let entry = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (!entry) {
    const fromSession = readSessionEntry<T>(key);
    if (fromSession) {
      entry = fromSession;
      memoryCache.set(key, fromSession);
    }
  }
  if (!entry) return null;
  const isExpired = now - entry.savedAt > entry.ttlMs;
  if (isExpired && !options?.allowStale) {
    return null;
  }
  return entry.value;
}

export function isCacheFresh(key: string): boolean {
  const now = Date.now();
  const entry = (memoryCache.get(key) ?? readSessionEntry(key)) as CacheEntry<unknown> | null;
  if (!entry) return false;
  return now - entry.savedAt <= entry.ttlMs;
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number = 60_000): void {
  const entry: CacheEntry<T> = {
    value,
    savedAt: Date.now(),
    ttlMs,
  };
  memoryCache.set(key, entry);
  writeSessionEntry(key, entry);
}

export function invalidateCachedPrefix(prefix: string): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  if (typeof window === 'undefined') return;
  try {
    const fullPrefix = SESSION_PREFIX + prefix;
    const toRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

export function clearClientCache(): void {
  memoryCache.clear();
  if (typeof window === 'undefined') return;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(SESSION_PREFIX)) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
