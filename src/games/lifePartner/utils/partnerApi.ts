import { FictionalPartnerProfile, GenderChoice, PartnerPlayer } from '../types';
import { detectDeviceCountry } from './countryDetector';
import {
  cacheRealPhotoUrl,
  getSeenPartnerNames,
  getSeenPhotoIds,
  getSeenPhotoUrls,
  getSeenProfileIds,
  markPartnerMatchSeen,
} from './photoCache';

const CONFIGURED_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  if (CONFIGURED_API_BASE_URL) {
    return CONFIGURED_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function resolveApiUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return pathOrUrl;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const baseUrl = getApiBaseUrl();
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}

export function getTargetPartnerGender(playerGender: GenderChoice): GenderChoice {
  return playerGender === 'MALE' ? 'FEMALE' : 'MALE';
}

interface ServerPartnerResponse {
  profileId: string | null;
  profileSource: 'admin' | 'generated';
  gender: GenderChoice;
  hasPhoto: boolean;
  photoId: string | null;
  portraitUrl: string | null;
  age: number;
  name: string;
  personality: string;
  interests: string[];
  hobby: string;
  favoriteFood: string;
  relationshipStyle: string;
  nameBn?: string;
  personalityBn?: string;
  interestsBn?: string[];
  hobbyBn?: string;
  favoriteFoodBn?: string;
  relationshipStyleBn?: string;
  hasSecret: boolean;
  secretToken: string;
  photoSource: string;
  countryMatch: 'exact' | 'pool';
  resolvedCountryCode: string;
  resolvedCountryName: string;
  error?: string;
  code?: string;
}

export class OfflineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OfflineError';
  }
}

export class NoPartnerPhotosError extends Error {
  constructor(message = 'No partner photos are available yet. Please try again later.') {
    super(message);
    this.name = 'NoPartnerPhotosError';
  }
}

function prependUnique(first: string | null | undefined, rest: string[]): string[] {
  const cleaned = (first ?? '').trim();
  if (!cleaned) return rest;
  return [cleaned, ...rest.filter((item) => item !== cleaned)];
}

async function requestMatchOnce(
  playerGender: GenderChoice,
  excludePhotoIds: string[],
  excludePhotoUrls: string[],
  excludeProfileIds: string[],
  excludeNames: string[]
): Promise<ServerPartnerResponse> {
  const targetGender = getTargetPartnerGender(playerGender);
  const detected = detectDeviceCountry();

  const response = await fetch(resolveApiUrl('/api/partner/generate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      playerGender,
      targetPartnerGender: targetGender,
      countryCode: detected.countryCode,
      countryName: detected.countryName,
      excludePhotoIds,
      excludePhotoUrls,
      excludeProfileIds,
      excludeNames,
      randomSeed: Math.floor(Math.random() * 1_000_000),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<ServerPartnerResponse>;
  if (!response.ok) {
    if (data.code === 'NO_PHOTOS_AVAILABLE' || response.status === 404) {
      throw new NoPartnerPhotosError(
        data.error || 'No partner photos are available yet. Please try again later.'
      );
    }
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  if (!data.name) {
    throw new NoPartnerPhotosError('No partner profiles are available yet. Please try again later.');
  }

  return data as ServerPartnerResponse;
}

function mergeUniqueLists(...lists: string[][]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const item of list) {
      const cleaned = (item ?? '').trim();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
      }
    }
  }
  return out;
}

export interface PartnerSessionExclusions {
  photoIds?: string[];
  photoUrls?: string[];
  profileIds?: string[];
  names?: string[];
}

/**
 * Fetches ONE random ACTIVE opposite-gender fictional partner profile (with both EN & BN text)
 * paired with its uploaded real photo (or clean placeholder metadata if no photo is uploaded yet).
 * Never returns secretInfo before rewarded confirmation, and never generates AI faces.
 */
export async function fetchOnlinePartnerMatch(
  player: PartnerPlayer,
  previousPartner?: FictionalPartnerProfile,
  extraExclusions?: PartnerSessionExclusions
): Promise<FictionalPartnerProfile> {
  if (!player.gender) {
    throw new Error('Please select Male or Female first.');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new OfflineError(
      'No internet connection detected. Online Game needs internet access to load a partner match.'
    );
  }

  const excludeIds = mergeUniqueLists(
    prependUnique(previousPartner?.photoId, []),
    extraExclusions?.photoIds ?? [],
    getSeenPhotoIds()
  );
  const excludeUrls = mergeUniqueLists(
    prependUnique(previousPartner?.portraitUrl, []),
    extraExclusions?.photoUrls ?? [],
    getSeenPhotoUrls()
  );
  const excludeProfileIds = mergeUniqueLists(
    prependUnique(previousPartner?.profileId, []),
    extraExclusions?.profileIds ?? [],
    getSeenProfileIds()
  );
  const excludeNames = mergeUniqueLists(
    prependUnique(previousPartner?.name, []),
    extraExclusions?.names ?? [],
    getSeenPartnerNames()
  );

  const targetGender = getTargetPartnerGender(player.gender);
  let lastError: unknown = null;
  const maxAttempts = 3;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const data = await requestMatchOnce(
        player.gender,
        excludeIds,
        excludeUrls,
        excludeProfileIds,
        excludeNames
      );

      const hasPhoto = Boolean(data.hasPhoto && data.portraitUrl);
      const resolvedUrl = hasPhoto && data.portraitUrl ? resolveApiUrl(data.portraitUrl) : null;

      markPartnerMatchSeen({
        photoId: data.photoId,
        url: data.portraitUrl,
        profileId: data.profileId,
        name: data.name,
      });

      const cachedPortraitUrl = resolvedUrl ? await cacheRealPhotoUrl(resolvedUrl) : null;
      const interestsEn = Array.isArray(data.interests) ? data.interests : [];
      const interestsBn =
        Array.isArray(data.interestsBn) && data.interestsBn.length > 0
          ? data.interestsBn
          : interestsEn;

      return {
        profileId: typeof data.profileId === 'string' ? data.profileId : null,
        profileSource: data.profileSource === 'admin' ? 'admin' : 'generated',
        gender: data.gender === 'MALE' || data.gender === 'FEMALE' ? data.gender : targetGender,
        hasPhoto,
        photoId: data.photoId ?? null,
        portraitUrl: resolvedUrl,
        cachedPortraitUrl,
        age: Math.max(18, Math.min(80, data.age || 25)),
        name: data.name,
        personality: data.personality,
        interests: interestsEn,
        hobby: data.hobby,
        favoriteFood: data.favoriteFood,
        relationshipStyle: data.relationshipStyle,
        nameBn: (data.nameBn ?? '').trim() || data.name,
        personalityBn: (data.personalityBn ?? '').trim() || data.personality,
        interestsBn,
        hobbyBn: (data.hobbyBn ?? '').trim() || data.hobby,
        favoriteFoodBn: (data.favoriteFoodBn ?? '').trim() || data.favoriteFood,
        relationshipStyleBn: (data.relationshipStyleBn ?? '').trim() || data.relationshipStyle,
        hasSecret: data.hasSecret !== false && Boolean(data.secretToken),
        secretToken: data.secretToken || '',
        unlockedSecret: null,
        unlockedSecretBn: null,
        photoSource:
          data.photoSource || (hasPhoto ? 'Curated Game Photo Pool' : 'Placeholder Avatar'),
        countryMatch: data.countryMatch === 'exact' ? 'exact' : 'pool',
        resolvedCountryCode: data.resolvedCountryCode || 'BD',
        resolvedCountryName: data.resolvedCountryName || 'Bangladesh',
        disclaimer: hasPhoto
          ? 'Random Real Photo • Fictional Game Profile'
          : 'Fictional Game Profile',
      };
    } catch (err) {
      if (err instanceof NoPartnerPhotosError) {
        throw err;
      }
      lastError = err;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new OfflineError('Internet connection dropped. Please reconnect and tap Retry.');
      }
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to load a partner match right now. Please try again.');
}

/**
 * Reveals the server-held bilingual fictional Secret Information ONLY after the rewarded ad finishes.
 */
export async function revealPartnerSecret(
  secretToken: string,
  rewardConfirmed: boolean
): Promise<{ secretInfo: string; secretInfoBn: string }> {
  if (!rewardConfirmed) {
    throw new Error('Watch the full rewarded ad to unlock this secret.');
  }
  if (!secretToken) {
    throw new Error('Secret token is missing. Draw a new match to unlock a secret.');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new OfflineError('No internet connection detected. Reconnect to unlock the secret.');
  }

  const res = await fetch(resolveApiUrl('/api/partner/reveal-secret'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      secretToken,
      rewardConfirmed: true,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    secretInfo?: string;
    secretInfoBn?: string;
    error?: string;
  };

  if (!res.ok || !data.secretInfo) {
    throw new Error(data.error || 'Could not unlock the secret right now. Please try again.');
  }

  return {
    secretInfo: data.secretInfo,
    secretInfoBn: (data.secretInfoBn ?? '').trim() || data.secretInfo,
  };
}

export async function submitConsentedPlayerPhoto(params: {
  gender: GenderChoice;
  imageDataUrl: string;
  consentAccepted: boolean;
}): Promise<{ photoId: string; gender: GenderChoice; deleteToken: string }> {
  if (!params.consentAccepted) {
    throw new Error('Explicit consent is required before saving your photo to the database.');
  }
  const detected = detectDeviceCountry();

  const res = await fetch(resolveApiUrl('/api/photos/player-submit'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      gender: params.gender,
      countryCode: detected.countryCode,
      imageDataUrl: params.imageDataUrl,
      consentAccepted: true,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    photoId?: string;
    gender?: GenderChoice;
    deleteToken?: string;
    error?: string;
  };
  if (!res.ok || !data.photoId || !data.deleteToken) {
    throw new Error(data.error || 'Could not upload your photo to the game database.');
  }

  return {
    photoId: data.photoId,
    gender: data.gender ?? params.gender,
    deleteToken: data.deleteToken,
  };
}

export async function deleteSubmittedPlayerPhoto(
  photoId: string,
  deleteToken: string
): Promise<void> {
  const res = await fetch(
    resolveApiUrl(`/api/photos/player-submit/${encodeURIComponent(photoId)}`),
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'X-Photo-Delete-Token': deleteToken,
      },
      body: JSON.stringify({ deleteToken }),
    }
  );
  if (!res.ok && res.status !== 404) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not remove submitted photo from database.');
  }
}
