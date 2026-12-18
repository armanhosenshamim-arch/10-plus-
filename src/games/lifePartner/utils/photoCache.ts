const SEEN_IDS_STORAGE_KEY = 'life_partner_seen_ids_v1';
const SEEN_URLS_STORAGE_KEY = 'life_partner_seen_urls_v1';
const SEEN_PROFILES_STORAGE_KEY = 'life_partner_seen_profiles_v1';
const SEEN_NAMES_STORAGE_KEY = 'life_partner_seen_names_v1';
const MAX_TRACKED_ITEMS = 60;

const objectUrlCache = new Map<string, string>();

function readSessionList(key: string): string[] {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function appendSessionList(key: string, value: string): void {
  const trimmed = value.trim();
  if (!trimmed) return;
  try {
    const current = readSessionList(key);
    const updated = [trimmed, ...current.filter((u) => u !== trimmed)].slice(0, MAX_TRACKED_ITEMS);
    sessionStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function getSeenPhotoIds(): string[] {
  return readSessionList(SEEN_IDS_STORAGE_KEY);
}

export function getSeenPhotoUrls(): string[] {
  return readSessionList(SEEN_URLS_STORAGE_KEY);
}

export function getSeenProfileIds(): string[] {
  return readSessionList(SEEN_PROFILES_STORAGE_KEY);
}

export function getSeenPartnerNames(): string[] {
  return readSessionList(SEEN_NAMES_STORAGE_KEY);
}

export function markPartnerMatchSeen(params: {
  photoId?: string | null;
  url?: string | null;
  profileId?: string | null;
  name?: string | null;
}): void {
  if (params.photoId) {
    appendSessionList(SEEN_IDS_STORAGE_KEY, params.photoId);
  }
  if (params.url) {
    appendSessionList(SEEN_URLS_STORAGE_KEY, params.url);
  }
  if (params.profileId) {
    appendSessionList(SEEN_PROFILES_STORAGE_KEY, params.profileId);
  }
  if (params.name) {
    appendSessionList(SEEN_NAMES_STORAGE_KEY, params.name);
  }
}

export function clearPhotoSessionCache(): void {
  try {
    sessionStorage.removeItem(SEEN_IDS_STORAGE_KEY);
    sessionStorage.removeItem(SEEN_URLS_STORAGE_KEY);
    sessionStorage.removeItem(SEEN_PROFILES_STORAGE_KEY);
    sessionStorage.removeItem(SEEN_NAMES_STORAGE_KEY);
  } catch {
    // Ignore errors
  }
  for (const objUrl of objectUrlCache.values()) {
    URL.revokeObjectURL(objUrl);
  }
  objectUrlCache.clear();
}

/**
 * Session image cache: preloads and caches the active real photograph in memory
 * so switching player tabs or revisiting results avoids redundant downloads.
 */
export async function cacheRealPhotoUrl(resolvedUrl: string): Promise<string> {
  if (!resolvedUrl) return resolvedUrl;
  const cached = objectUrlCache.get(resolvedUrl);
  if (cached) return cached;

  try {
    const response = await fetch(resolvedUrl);
    if (response.ok) {
      const blob = await response.blob();
      if (blob.type.startsWith('image/')) {
        const localObjUrl = URL.createObjectURL(blob);
        objectUrlCache.set(resolvedUrl, localObjUrl);
        return localObjUrl;
      }
    }
  } catch {
    // Browser HTTP cache handles fallback cleanly
  }

  return resolvedUrl;
}
