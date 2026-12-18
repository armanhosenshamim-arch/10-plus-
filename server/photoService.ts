import crypto from 'node:crypto';
import {
  PhotoDashboardStats,
  PhotoGender,
  PhotoRecord,
  PhotoSourceType,
  PhotoStatus,
  deletePhotoRecord,
  getActivePhotosByGender,
  getPhotoById,
  getPhotoDashboardStats,
  insertPhoto,
  listPhotos,
  updatePhotoStatus,
} from './photoDb.ts';
import { getPhotoStorageAdapter, parseAndValidateImageDataUrl } from './photoStorage.ts';

export interface RandomGamePhotoResult {
  photoId: string;
  gender: PhotoGender;
  imageUrl: string;
  countryMatch: 'exact' | 'pool';
  resolvedCountryCode: string;
  createdAt: string;
}

export interface UploadPhotoParams {
  gender: PhotoGender;
  countryCode?: string;
  imageDataUrl: string;
  sourceType: PhotoSourceType;
  consentConfirmed: boolean;
}

export interface UploadedPlayerPhotoResult {
  photoId: string;
  gender: PhotoGender;
  deleteToken: string;
  createdAt: string;
}

const SOUTH_ASIA_CODES = new Set(['BD', 'IN', 'PK', 'NP', 'LK']);

function normalizeCountryCode(raw?: string): string {
  const cleaned = (raw ?? 'BD').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(cleaned) && cleaned !== 'ZZ' && cleaned !== 'XX') {
    return cleaned;
  }
  return 'BD';
}

function hashDeleteToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function pickRandomItem<T>(items: T[]): T | null {
  if (items.length === 0) return null;
  const idx = crypto.randomInt(0, items.length);
  return items[idx] ?? null;
}

/**
 * Reusable Game Photo Service:
 * Selects ONE random ACTIVE photo from the requested gender pool.
 * Prioritizes unseen photos and matching country/region without ever exposing
 * the full database or disabled entries.
 */
export function getRandomActivePhotoForGame(params: {
  gender: PhotoGender;
  countryCode?: string;
  excludeIds?: string[];
  excludeUrls?: string[];
}): RandomGamePhotoResult | null {
  const activePool = getActivePhotosByGender(params.gender);
  if (activePool.length === 0) {
    return null;
  }

  const normalizedCountry = normalizeCountryCode(params.countryCode);
  const excludeIdSet = new Set((params.excludeIds ?? []).filter(Boolean));
  const excludeUrlSet = new Set((params.excludeUrls ?? []).filter(Boolean));

  const isNotExcluded = (p: PhotoRecord) =>
    !excludeIdSet.has(p.id) && !excludeUrlSet.has(p.imageUrl);

  // 1. Try unseen photos matching exact country (e.g. BD)
  const unseenExact = activePool.filter(
    (p) => isNotExcluded(p) && p.countryCode === normalizedCountry
  );
  let chosen = pickRandomItem(unseenExact);
  let countryMatch: 'exact' | 'pool' = 'exact';

  // 2. Try unseen photos in regional South Asian pool if applicable
  if (!chosen && SOUTH_ASIA_CODES.has(normalizedCountry)) {
    const unseenRegional = activePool.filter(
      (p) => isNotExcluded(p) && SOUTH_ASIA_CODES.has(p.countryCode)
    );
    chosen = pickRandomItem(unseenRegional);
    countryMatch = 'pool';
  }

  // 3. Try any unseen ACTIVE photo in the target gender pool
  if (!chosen) {
    const unseenAny = activePool.filter(isNotExcluded);
    chosen = pickRandomItem(unseenAny);
    countryMatch = chosen?.countryCode === normalizedCountry ? 'exact' : 'pool';
  }

  // 4. If player has seen every active photo in this session, cycle cleanly
  //    (still avoiding the most recent photo if at least 2 active photos exist)
  if (!chosen) {
    const lastSeenId = params.excludeIds?.[0];
    const lastSeenUrl = params.excludeUrls?.[0];
    const notLastSeen =
      activePool.length > 1
        ? activePool.filter((p) => p.id !== lastSeenId && p.imageUrl !== lastSeenUrl)
        : activePool;
    chosen = pickRandomItem(notLastSeen.length > 0 ? notLastSeen : activePool);
    countryMatch = chosen?.countryCode === normalizedCountry ? 'exact' : 'pool';
  }

  if (!chosen) return null;

  return {
    photoId: chosen.id,
    gender: chosen.gender,
    imageUrl: chosen.imageUrl,
    countryMatch,
    resolvedCountryCode: chosen.countryCode,
    createdAt: chosen.createdAt,
  };
}

export async function uploadAdminPhoto(params: {
  gender: PhotoGender;
  countryCode?: string;
  imageDataUrl: unknown;
}): Promise<PhotoRecord> {
  const parsed = parseAndValidateImageDataUrl(params.imageDataUrl);
  const photoId = `ph_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const adapter = getPhotoStorageAdapter();
  const asset = await adapter.savePhoto(photoId, params.gender, parsed);

  const record: PhotoRecord = {
    id: photoId,
    gender: params.gender,
    countryCode: normalizeCountryCode(params.countryCode),
    storageDriver: asset.storageDriver,
    storageKey: asset.storageKey,
    imageUrl: asset.imageUrl,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    sourceType: 'admin',
    status: 'active',
    consentConfirmed: true,
    ownerDeleteTokenHash: null,
    createdAt: new Date().toISOString(),
  };

  insertPhoto(record);
  return record;
}

export async function uploadConsentedPlayerPhoto(params: {
  gender: PhotoGender;
  countryCode?: string;
  imageDataUrl: unknown;
  consentConfirmed: boolean;
}): Promise<UploadedPlayerPhotoResult> {
  if (!params.consentConfirmed) {
    throw new Error('Explicit player consent is required before uploading a photo to the pool.');
  }

  const parsed = parseAndValidateImageDataUrl(params.imageDataUrl);
  const photoId = `ph_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const deleteToken = crypto.randomBytes(24).toString('hex');
  const adapter = getPhotoStorageAdapter();
  const asset = await adapter.savePhoto(photoId, params.gender, parsed);
  const createdAt = new Date().toISOString();

  const record: PhotoRecord = {
    id: photoId,
    gender: params.gender,
    countryCode: normalizeCountryCode(params.countryCode),
    storageDriver: asset.storageDriver,
    storageKey: asset.storageKey,
    imageUrl: asset.imageUrl,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    sourceType: 'player_consent',
    status: 'active',
    consentConfirmed: true,
    ownerDeleteTokenHash: hashDeleteToken(deleteToken),
    createdAt,
  };

  insertPhoto(record);

  return {
    photoId,
    gender: record.gender,
    deleteToken,
    createdAt,
  };
}

export async function deletePhotoById(id: string): Promise<boolean> {
  const deleted = deletePhotoRecord(id);
  if (!deleted) return false;
  const adapter = getPhotoStorageAdapter(deleted.storageDriver);
  await adapter.deletePhoto(deleted.storageKey);
  return true;
}

export async function deletePlayerPhotoByToken(
  photoId: string,
  deleteToken: string
): Promise<'deleted' | 'not_found' | 'forbidden'> {
  const existing = getPhotoById(photoId);
  if (!existing) return 'not_found';
  if (!existing.ownerDeleteTokenHash || !deleteToken) return 'forbidden';

  const expected = Buffer.from(existing.ownerDeleteTokenHash, 'hex');
  const actual = Buffer.from(hashDeleteToken(deleteToken), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return 'forbidden';
  }

  await deletePhotoById(photoId);
  return 'deleted';
}

export function setPhotoStatus(id: string, status: PhotoStatus): PhotoRecord | null {
  return updatePhotoStatus(id, status);
}

export function getAdminDashboardSummary(): PhotoDashboardStats {
  return getPhotoDashboardStats();
}

export function listAdminPhotos(options?: {
  gender?: 'ALL' | PhotoGender;
  status?: 'ALL' | PhotoStatus;
  limit?: number;
  offset?: number;
}): { items: PhotoRecord[]; totalCount: number } {
  return listPhotos(options);
}

export async function readPhotoAssetBytes(photo: PhotoRecord): Promise<Buffer | null> {
  if (photo.storageDriver !== 'local') return null;
  const adapter = getPhotoStorageAdapter('local');
  return adapter.readLocalPhoto(photo.storageKey);
}

export function getPhotoMetadata(id: string): PhotoRecord | null {
  return getPhotoById(id);
}
