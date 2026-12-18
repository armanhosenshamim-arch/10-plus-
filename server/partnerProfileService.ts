import crypto from 'node:crypto';
import {
  PartnerProfileRecord,
  PhotoGender,
  PhotoRecord,
  PhotoStatus,
  deletePartnerProfileRecord,
  getActivePartnerProfilesByGender,
  getActivePhotosByGender,
  getPartnerProfileById,
  getPhotoById,
  insertPartnerProfile,
  listPartnerProfiles,
  updatePartnerProfileRecord,
  updatePartnerProfileStatus,
} from './photoDb.ts';
import { getRandomActivePhotoForGame } from './photoService.ts';

const EPHEMERAL_SECRET_KEY = crypto.randomBytes(32);
const SECRET_TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_TRANSIENT_SECRETS = 500;

interface TransientSecretEntry {
  secretInfo: string;
  secretInfoBn: string;
  exp: number;
}

const transientSecrets = new Map<string, TransientSecretEntry>();

function getSecretSigningKey(): Buffer {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(`partner-secret:${configured}`).digest();
  }
  return EPHEMERAL_SECRET_KEY;
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function pruneTransientSecrets(): void {
  const now = Date.now();
  for (const [key, entry] of transientSecrets.entries()) {
    if (entry.exp <= now) {
      transientSecrets.delete(key);
    }
  }
  while (transientSecrets.size > MAX_TRANSIENT_SECRETS) {
    const oldestKey = transientSecrets.keys().next().value;
    if (!oldestKey) break;
    transientSecrets.delete(oldestKey);
  }
}

function signTokenPayload(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecretSigningKey())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSecretSigningKey())
    .update(encoded)
    .digest('base64url');

  if (!safeEqualText(sig, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Issues a signed opaque token for a stored SQLite partner profile's secret.
 * Neither the English nor the Bengali secret is sent in the initial match response;
 * both are revealed only when /api/partner/reveal-secret is called after rewarded ad completion.
 */
export function issueProfileSecretToken(profileId: string): string {
  return signTokenPayload({
    kind: 'profile',
    profileId,
    exp: Date.now() + SECRET_TOKEN_TTL_MS,
  });
}

/**
 * Stores a freshly generated bilingual fictional secret server-side and returns
 * an opaque signed token so it remains locked until the rewarded ad finishes.
 */
export function issueTransientSecretToken(secretInfo: string, secretInfoBn = ''): string {
  pruneTransientSecrets();
  const id = crypto.randomUUID();
  const exp = Date.now() + SECRET_TOKEN_TTL_MS;
  transientSecrets.set(id, {
    secretInfo,
    secretInfoBn: secretInfoBn || secretInfo,
    exp,
  });
  return signTokenPayload({
    kind: 'transient',
    secretId: id,
    exp,
  });
}

export function resolveSecretFromToken(
  token: string
): { secretInfo: string; secretInfoBn: string } | null {
  pruneTransientSecrets();
  const payload = verifyTokenPayload(token);
  if (!payload) return null;

  if (payload.kind === 'profile' && typeof payload.profileId === 'string') {
    const profile = getPartnerProfileById(payload.profileId);
    if (!profile || profile.status !== 'active') return null;
    return {
      secretInfo: profile.secretInfo,
      secretInfoBn: profile.secretInfoBn || profile.secretInfo,
    };
  }

  if (payload.kind === 'transient' && typeof payload.secretId === 'string') {
    const entry = transientSecrets.get(payload.secretId);
    if (!entry || entry.exp <= Date.now()) return null;
    return {
      secretInfo: entry.secretInfo,
      secretInfoBn: entry.secretInfoBn || entry.secretInfo,
    };
  }

  return null;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultilineText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\r/g, '').trim().slice(0, maxLen);
}

function parseInterests(raw: unknown, maxItemLen = 60): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => cleanText(item, maxItemLen))
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,،]/)
      .map((item) => cleanText(item, maxItemLen))
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

export interface PartnerProfileInput {
  id?: unknown;
  gender: unknown;
  photoId?: unknown;
  age: unknown;
  // English fields
  name: unknown;
  personality: unknown;
  hobby: unknown;
  favoriteFood: unknown;
  interests: unknown;
  relationshipStyle: unknown;
  secretInfo: unknown;
  // Separate Bengali fields
  nameBn?: unknown;
  personalityBn?: unknown;
  hobbyBn?: unknown;
  favoriteFoodBn?: unknown;
  interestsBn?: unknown;
  relationshipStyleBn?: unknown;
  secretInfoBn?: unknown;
  enManuallyEdited?: unknown;
  status?: unknown;
}

function validateProfileInput(
  input: PartnerProfileInput,
  existing?: PartnerProfileRecord
): {
  gender: PhotoGender;
  photoId: string | null;
  age: number;
  name: string;
  personality: string;
  hobby: string;
  favoriteFood: string;
  interests: string[];
  relationshipStyle: string;
  secretInfo: string;
  nameBn: string;
  personalityBn: string;
  hobbyBn: string;
  favoriteFoodBn: string;
  interestsBn: string[];
  relationshipStyleBn: string;
  secretInfoBn: string;
  enManuallyEdited: boolean;
  status: PhotoStatus;
} {
  const rawGender = typeof input.gender === 'string' ? input.gender.trim().toUpperCase() : '';
  if (rawGender !== 'MALE' && rawGender !== 'FEMALE') {
    throw new Error('Gender pool must be MALE or FEMALE.');
  }
  const gender: PhotoGender = rawGender;

  const parsedAge = Number(input.age);
  if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 80) {
    throw new Error('Adult Age must be between 18 and 80.');
  }
  const age = Math.round(parsedAge);

  const name = cleanText(input.name, 64);
  if (name.length < 2) {
    throw new Error('English Partner Name is required (at least 2 characters).');
  }

  const personality = cleanMultilineText(input.personality, 320);
  if (personality.length < 4) {
    throw new Error('English Personality description is required.');
  }

  const hobby = cleanText(input.hobby, 140);
  if (hobby.length < 2) {
    throw new Error('English Hobby is required.');
  }

  const favoriteFood = cleanText(input.favoriteFood, 140);
  if (favoriteFood.length < 2) {
    throw new Error('English Favorite Food is required.');
  }

  const interests = parseInterests(input.interests, 60);
  if (interests.length === 0) {
    throw new Error('Enter at least one English interest (comma-separated).');
  }

  const relationshipStyle = cleanMultilineText(input.relationshipStyle, 280);
  if (relationshipStyle.length < 4) {
    throw new Error('English Relationship Style is required.');
  }

  const secretInfo = cleanMultilineText(input.secretInfo, 420);
  if (secretInfo.length < 4) {
    throw new Error('English Secret Information is required so every partner has a unique secret.');
  }

  // Separate Bengali fields — preserved verbatim, never overwriting English
  const nameBn =
    input.nameBn !== undefined ? cleanText(input.nameBn, 80) : existing?.nameBn ?? '';
  const personalityBn =
    input.personalityBn !== undefined
      ? cleanMultilineText(input.personalityBn, 420)
      : existing?.personalityBn ?? '';
  const hobbyBn =
    input.hobbyBn !== undefined ? cleanText(input.hobbyBn, 180) : existing?.hobbyBn ?? '';
  const favoriteFoodBn =
    input.favoriteFoodBn !== undefined
      ? cleanText(input.favoriteFoodBn, 180)
      : existing?.favoriteFoodBn ?? '';
  const interestsBn =
    input.interestsBn !== undefined
      ? parseInterests(input.interestsBn, 80)
      : existing?.interestsBn ?? [];
  const relationshipStyleBn =
    input.relationshipStyleBn !== undefined
      ? cleanMultilineText(input.relationshipStyleBn, 360)
      : existing?.relationshipStyleBn ?? '';
  const secretInfoBn =
    input.secretInfoBn !== undefined
      ? cleanMultilineText(input.secretInfoBn, 520)
      : existing?.secretInfoBn ?? '';

  const enManuallyEdited =
    typeof input.enManuallyEdited === 'boolean'
      ? input.enManuallyEdited
      : existing?.enManuallyEdited ?? false;

  let photoId: string | null = null;
  if (typeof input.photoId === 'string' && input.photoId.trim().length > 0) {
    const candidateId = input.photoId.trim();
    const photo = getPhotoById(candidateId);
    if (!photo) {
      throw new Error('Selected photo was not found in the database.');
    }
    if (photo.gender !== gender) {
      throw new Error(`Selected photo belongs to the ${photo.gender} pool, not ${gender}.`);
    }
    photoId = photo.id;
  }

  const rawStatus = typeof input.status === 'string' ? input.status.trim().toLowerCase() : 'active';
  const status: PhotoStatus = rawStatus === 'disabled' ? 'disabled' : 'active';

  return {
    gender,
    photoId,
    age,
    name,
    personality,
    hobby,
    favoriteFood,
    interests,
    relationshipStyle,
    secretInfo,
    nameBn,
    personalityBn,
    hobbyBn,
    favoriteFoodBn,
    interestsBn,
    relationshipStyleBn,
    secretInfoBn,
    enManuallyEdited,
    status,
  };
}

export function createAdminPartnerProfile(input: PartnerProfileInput): PartnerProfileRecord {
  const valid = validateProfileInput(input);
  let id = `prf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

  if (typeof input.id === 'string' && input.id.trim().length > 0) {
    const customId = input.id.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,32}$/.test(customId)) {
      throw new Error('Profile ID must be 2–32 letters, numbers, hyphens, or underscores.');
    }
    if (getPartnerProfileById(customId)) {
      throw new Error(`Profile ID "${customId}" already exists.`);
    }
    id = customId;
  }

  const now = new Date().toISOString();
  const record: PartnerProfileRecord = {
    id,
    ...valid,
    createdAt: now,
    updatedAt: now,
  };
  insertPartnerProfile(record);
  return record;
}

export function editAdminPartnerProfile(
  id: string,
  input: PartnerProfileInput
): PartnerProfileRecord | null {
  const existing = getPartnerProfileById(id);
  if (!existing) return null;
  const valid = validateProfileInput(input, existing);
  return updatePartnerProfileRecord(id, valid);
}

export function setAdminPartnerProfileStatus(
  id: string,
  status: PhotoStatus
): PartnerProfileRecord | null {
  return updatePartnerProfileStatus(id, status);
}

export function deleteAdminPartnerProfile(id: string): boolean {
  return deletePartnerProfileRecord(id);
}

export function listAdminPartnerProfiles(options?: {
  gender?: 'ALL' | PhotoGender;
  status?: 'ALL' | PhotoStatus;
  limit?: number;
  offset?: number;
}): { items: Array<PartnerProfileRecord & { photo: PhotoRecord | null }>; totalCount: number } {
  const result = listPartnerProfiles(options);
  return {
    totalCount: result.totalCount,
    items: result.items.map((profile) => ({
      ...profile,
      photo: profile.photoId ? getPhotoById(profile.photoId) : null,
    })),
  };
}

function pickRandom<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  return items[crypto.randomInt(0, items.length)] ?? null;
}

export interface SelectedAdminPartnerMatch {
  profile: PartnerProfileRecord;
  photo: {
    photoId: string;
    imageUrl: string;
    countryMatch: 'exact' | 'pool';
    resolvedCountryCode: string;
  } | null;
}

/**
 * Selects a random ACTIVE admin-managed partner profile for the target gender pool.
 * - Prioritizes unseen profiles (and unseen photos when available).
 * - If the profile has a linked ACTIVE photo, returns that exact uploaded photo.
 * - If unlinked and ACTIVE real photos exist in the matching gender pool, pairs with a random unseen one.
 * - If no photo exists yet, returns the profile with `photo: null` so the UI shows a clean placeholder
 *   until the administrator uploads a real photo (never generates AI faces).
 */
export function selectRandomAdminPartner(params: {
  targetGender: PhotoGender;
  countryCode: string;
  excludeProfileIds: string[];
  excludePhotoIds: string[];
  excludePhotoUrls: string[];
  allowFallbackToUnseenPhotos: boolean;
}): SelectedAdminPartnerMatch | null {
  const activeProfiles = getActivePartnerProfilesByGender(params.targetGender);
  if (activeProfiles.length === 0) return null;

  const activePhotos = getActivePhotosByGender(params.targetGender);
  const activePhotoMap = new Map(activePhotos.map((p) => [p.id, p]));

  const excludeProfileSet = new Set(params.excludeProfileIds);
  const excludePhotoIdSet = new Set(params.excludePhotoIds);

  // 1. Prefer unseen profiles that have an active linked photo (or can draw from active pool)
  const unseenWithFreshPhoto = activeProfiles.filter(
    (prof) =>
      !excludeProfileSet.has(prof.id) &&
      prof.photoId !== null &&
      activePhotoMap.has(prof.photoId) &&
      !excludePhotoIdSet.has(prof.photoId)
  );
  let chosenProfile = pickRandom(unseenWithFreshPhoto);

  // 2. Next prefer any unseen profile (linked or unlinked, with or without uploaded photo)
  if (!chosenProfile) {
    const unseenProfile = activeProfiles.filter((prof) => !excludeProfileSet.has(prof.id));
    chosenProfile = pickRandom(unseenProfile);
  }

  // 3. If all active profiles were seen, optionally let caller pair an unseen unlinked photo with generated text
  if (!chosenProfile && params.allowFallbackToUnseenPhotos && activePhotos.length > 0) {
    const linkedPhotoIds = new Set(activeProfiles.map((p) => p.photoId).filter(Boolean));
    const hasUnseenUnlinkedPhoto = activePhotos.some(
      (ph) => !excludePhotoIdSet.has(ph.id) && !linkedPhotoIds.has(ph.id)
    );
    if (hasUnseenUnlinkedPhoto) {
      return null;
    }
  }

  // 4. Cycle cleanly across active profiles, avoiding the most recently drawn session profiles
  if (!chosenProfile) {
    const recentWindowCount = Math.min(Math.max(0, activeProfiles.length - 1), 10);
    const recentProfileIds = new Set(params.excludeProfileIds.slice(0, recentWindowCount));
    const freshEnough = activeProfiles.filter((p) => !recentProfileIds.has(p.id));
    const lastProfileId = params.excludeProfileIds[0];
    const notLast =
      activeProfiles.length > 1
        ? activeProfiles.filter((p) => p.id !== lastProfileId)
        : activeProfiles;
    const pool =
      freshEnough.length > 0
        ? freshEnough
        : notLast.length > 0
          ? notLast
          : activeProfiles;
    chosenProfile = pickRandom(pool);
  }

  if (!chosenProfile) return null;

  // Preserve exact linked photo when active (never mix another profile's photo)
  if (chosenProfile.photoId) {
    const linked = activePhotoMap.get(chosenProfile.photoId);
    if (linked) {
      return {
        profile: chosenProfile,
        photo: {
          photoId: linked.id,
          imageUrl: linked.imageUrl,
          countryMatch:
            linked.countryCode === params.countryCode.toUpperCase() ? 'exact' : 'pool',
          resolvedCountryCode: linked.countryCode,
        },
      };
    }
    // Linked photo was disabled; show clean placeholder instead of swapping someone else's photo
    return {
      profile: chosenProfile,
      photo: null,
    };
  }

  // Unlinked profile: draw ONLY from unlinked pool photos (never steal a photo pinned to another profile)
  const pinnedPhotoIds = new Set(
    activeProfiles.map((p) => p.photoId).filter((id): id is string => Boolean(id))
  );
  const hasAnyUnlinkedPoolPhoto = activePhotos.some((ph) => !pinnedPhotoIds.has(ph.id));
  if (!hasAnyUnlinkedPoolPhoto) {
    return {
      profile: chosenProfile,
      photo: null,
    };
  }

  const randomPhoto = getRandomActivePhotoForGame({
    gender: params.targetGender,
    countryCode: params.countryCode,
    excludeIds: [...params.excludePhotoIds, ...Array.from(pinnedPhotoIds)],
    excludeUrls: params.excludePhotoUrls,
  });

  if (!randomPhoto || pinnedPhotoIds.has(randomPhoto.photoId)) {
    return {
      profile: chosenProfile,
      photo: null,
    };
  }

  return {
    profile: chosenProfile,
    photo: {
      photoId: randomPhoto.photoId,
      imageUrl: randomPhoto.imageUrl,
      countryMatch: randomPhoto.countryMatch,
      resolvedCountryCode: randomPhoto.resolvedCountryCode,
    },
  };
}
