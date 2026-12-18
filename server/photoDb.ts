import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEED_PARTNER_PROFILES } from './seedProfiles.ts';

export type PhotoGender = 'MALE' | 'FEMALE';
export type PhotoStatus = 'active' | 'disabled';
export type PhotoSourceType = 'admin' | 'player_consent';
export type StorageDriver = 'local' | 'cloudinary';

export interface PhotoRecord {
  id: string;
  gender: PhotoGender;
  countryCode: string;
  storageDriver: StorageDriver;
  storageKey: string;
  imageUrl: string;
  mimeType: string;
  byteSize: number;
  sourceType: PhotoSourceType;
  status: PhotoStatus;
  consentConfirmed: boolean;
  ownerDeleteTokenHash: string | null;
  createdAt: string;
}

export interface PartnerProfileRecord {
  id: string;
  gender: PhotoGender;
  photoId: string | null;
  age: number;
  // Separate English fields
  name: string;
  personality: string;
  hobby: string;
  favoriteFood: string;
  interests: string[];
  relationshipStyle: string;
  secretInfo: string;
  // Separate Bengali fields
  nameBn: string;
  personalityBn: string;
  hobbyBn: string;
  favoriteFoodBn: string;
  interestsBn: string[];
  relationshipStyleBn: string;
  secretInfoBn: string;
  // Tracks whether admin manually edited the English version so auto-translation never overwrites it
  enManuallyEdited: boolean;
  status: PhotoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoDashboardStats {
  totalMale: number;
  totalFemale: number;
  activeMale: number;
  activeFemale: number;
  disabledPhotos: number;
  totalPhotos: number;
  playerSubmittedCount: number;
  totalProfiles: number;
  activeProfiles: number;
  activeMaleProfiles: number;
  activeFemaleProfiles: number;
  recentUploads: PhotoRecord[];
}

export interface StoredAdminAuth {
  username: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface RawPhotoRow {
  id: string;
  gender: string;
  country_code: string;
  storage_driver: string;
  storage_key: string;
  image_url: string;
  mime_type: string;
  byte_size: number;
  source_type: string;
  status: string;
  consent_confirmed: number;
  owner_delete_token_hash: string | null;
  created_at: string;
}

interface RawPartnerProfileRow {
  id: string;
  gender: string;
  photo_id: string | null;
  name: string;
  age: number;
  personality: string;
  hobby: string;
  favorite_food: string;
  interests_json: string;
  relationship_style: string;
  secret_info: string;
  name_bn?: string | null;
  personality_bn?: string | null;
  hobby_bn?: string | null;
  favorite_food_bn?: string | null;
  interests_bn_json?: string | null;
  relationship_style_bn?: string | null;
  secret_info_bn?: string | null;
  en_manually_edited?: number | null;
  status: string;
  created_at: string;
  updated_at: string;
}

const SEED_ID_SET = new Set(SEED_PARTNER_PROFILES.map((p) => p.id));

export function resolveDataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  const dir = configured ? path.resolve(configured) : path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

let dbInstance: DatabaseSync | null = null;

function ensureBilingualProfileColumns(db: DatabaseSync): void {
  const existingCols = new Set(
    (
      db.prepare(`PRAGMA table_info(partner_profiles)`).all() as unknown as Array<{ name: string }>
    ).map((c) => c.name)
  );

  const additiveColumns: Array<{ name: string; sql: string }> = [
    { name: 'name_bn', sql: `ALTER TABLE partner_profiles ADD COLUMN name_bn TEXT NOT NULL DEFAULT ''` },
    {
      name: 'personality_bn',
      sql: `ALTER TABLE partner_profiles ADD COLUMN personality_bn TEXT NOT NULL DEFAULT ''`,
    },
    { name: 'hobby_bn', sql: `ALTER TABLE partner_profiles ADD COLUMN hobby_bn TEXT NOT NULL DEFAULT ''` },
    {
      name: 'favorite_food_bn',
      sql: `ALTER TABLE partner_profiles ADD COLUMN favorite_food_bn TEXT NOT NULL DEFAULT ''`,
    },
    {
      name: 'interests_bn_json',
      sql: `ALTER TABLE partner_profiles ADD COLUMN interests_bn_json TEXT NOT NULL DEFAULT '[]'`,
    },
    {
      name: 'relationship_style_bn',
      sql: `ALTER TABLE partner_profiles ADD COLUMN relationship_style_bn TEXT NOT NULL DEFAULT ''`,
    },
    {
      name: 'secret_info_bn',
      sql: `ALTER TABLE partner_profiles ADD COLUMN secret_info_bn TEXT NOT NULL DEFAULT ''`,
    },
    {
      name: 'en_manually_edited',
      sql: `ALTER TABLE partner_profiles ADD COLUMN en_manually_edited INTEGER NOT NULL DEFAULT 0`,
    },
  ];

  for (const col of additiveColumns) {
    if (!existingCols.has(col.name)) {
      db.exec(col.sql);
    }
  }
}

export function getPhotoDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dataDir = resolveDataDir();
  const dbPath = path.join(dataDir, 'photos.db');
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      gender TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
      country_code TEXT NOT NULL DEFAULT 'BD',
      storage_driver TEXT NOT NULL DEFAULT 'local',
      storage_key TEXT NOT NULL,
      image_url TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      byte_size INTEGER NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'admin' CHECK (source_type IN ('admin', 'player_consent')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      consent_confirmed INTEGER NOT NULL DEFAULT 1,
      owner_delete_token_hash TEXT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_photos_pool_status ON photos (gender, status, country_code);
    CREATE INDEX IF NOT EXISTS idx_photos_created ON photos (created_at DESC);

    CREATE TABLE IF NOT EXISTS admin_auth (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS partner_profiles (
      id TEXT PRIMARY KEY,
      gender TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
      photo_id TEXT NULL REFERENCES photos(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      age INTEGER NOT NULL CHECK (age >= 18 AND age <= 80),
      personality TEXT NOT NULL,
      hobby TEXT NOT NULL,
      favorite_food TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      relationship_style TEXT NOT NULL,
      secret_info TEXT NOT NULL,
      name_bn TEXT NOT NULL DEFAULT '',
      personality_bn TEXT NOT NULL DEFAULT '',
      hobby_bn TEXT NOT NULL DEFAULT '',
      favorite_food_bn TEXT NOT NULL DEFAULT '',
      interests_bn_json TEXT NOT NULL DEFAULT '[]',
      relationship_style_bn TEXT NOT NULL DEFAULT '',
      secret_info_bn TEXT NOT NULL DEFAULT '',
      en_manually_edited INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_partner_profiles_gender_status ON partner_profiles (gender, status);
    CREATE INDEX IF NOT EXISTS idx_partner_profiles_photo_id ON partner_profiles (photo_id);

    CREATE TABLE IF NOT EXISTS deleted_seed_profiles (
      id TEXT PRIMARY KEY,
      deleted_at TEXT NOT NULL
    );
  `);

  // Non-destructive additive migration for databases created before bilingual fields existed
  ensureBilingualProfileColumns(db);

  dbInstance = db;
  return db;
}

/**
 * Safely seeds the 40 default fictional adult profiles (F01–F20, M01–M20).
 * - NEVER deletes, modifies, or resets existing uploaded photos.
 * - NEVER overwrites an existing profile row (admin edits & photo links are preserved).
 * - NEVER re-inserts a seed profile that an administrator explicitly deleted.
 */
export function seedDefaultPartnerProfiles(): { inserted: number; skipped: number } {
  const db = getPhotoDb();
  const deletedRows = db
    .prepare(`SELECT id FROM deleted_seed_profiles`)
    .all() as unknown as Array<{ id: string }>;
  const deletedIds = new Set(deletedRows.map((r) => r.id));

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO partner_profiles (
      id, gender, photo_id, name, age, personality, hobby,
      favorite_food, interests_json, relationship_style, secret_info,
      name_bn, personality_bn, hobby_bn, favorite_food_bn,
      interests_bn_json, relationship_style_bn, secret_info_bn,
      en_manually_edited, status, created_at, updated_at
    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)
  `);

  const now = new Date().toISOString();
  let inserted = 0;
  let skipped = 0;

  for (const seed of SEED_PARTNER_PROFILES) {
    if (deletedIds.has(seed.id)) {
      skipped += 1;
      continue;
    }
    const res = stmt.run(
      seed.id,
      seed.gender,
      seed.name,
      seed.age,
      seed.personality,
      seed.hobby,
      seed.favoriteFood,
      JSON.stringify(seed.interests),
      seed.relationshipStyle,
      seed.secretInfo,
      seed.nameBn,
      seed.personalityBn,
      seed.hobbyBn,
      seed.favoriteFoodBn,
      JSON.stringify(seed.interestsBn),
      seed.relationshipStyleBn,
      seed.secretInfoBn,
      now,
      now
    );
    if (res.changes > 0) {
      inserted += 1;
    } else {
      skipped += 1;
    }
  }

  return { inserted, skipped };
}

function mapRow(row: RawPhotoRow): PhotoRecord {
  return {
    id: row.id,
    gender: row.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
    countryCode: row.country_code,
    storageDriver: row.storage_driver === 'cloudinary' ? 'cloudinary' : 'local',
    storageKey: row.storage_key,
    imageUrl: row.image_url,
    mimeType: row.mime_type,
    byteSize: row.byte_size,
    sourceType: row.source_type === 'player_consent' ? 'player_consent' : 'admin',
    status: row.status === 'disabled' ? 'disabled' : 'active',
    consentConfirmed: row.consent_confirmed === 1,
    ownerDeleteTokenHash: row.owner_delete_token_hash ?? null,
    createdAt: row.created_at,
  };
}

export function insertPhoto(record: PhotoRecord): void {
  const db = getPhotoDb();
  const stmt = db.prepare(`
    INSERT INTO photos (
      id, gender, country_code, storage_driver, storage_key, image_url,
      mime_type, byte_size, source_type, status, consent_confirmed,
      owner_delete_token_hash, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    record.id,
    record.gender,
    record.countryCode,
    record.storageDriver,
    record.storageKey,
    record.imageUrl,
    record.mimeType,
    record.byteSize,
    record.sourceType,
    record.status,
    record.consentConfirmed ? 1 : 0,
    record.ownerDeleteTokenHash,
    record.createdAt
  );
}

export function getPhotoById(id: string): PhotoRecord | null {
  const db = getPhotoDb();
  const row = db
    .prepare(`SELECT * FROM photos WHERE id = ? LIMIT 1`)
    .get(id) as RawPhotoRow | undefined;
  return row ? mapRow(row) : null;
}

export function listPhotos(options?: {
  gender?: 'ALL' | PhotoGender;
  status?: 'ALL' | PhotoStatus;
  limit?: number;
  offset?: number;
}): { items: PhotoRecord[]; totalCount: number } {
  const db = getPhotoDb();
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (options?.gender && options.gender !== 'ALL') {
    clauses.push('gender = ?');
    params.push(options.gender);
  }
  if (options?.status && options.status !== 'ALL') {
    clauses.push('status = ?');
    params.push(options.status);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.min(200, Math.max(1, options?.limit ?? 100));
  const offset = Math.max(0, options?.offset ?? 0);

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM photos ${whereSql}`)
    .get(...params) as { total: number } | undefined;

  const rows = db
    .prepare(`SELECT * FROM photos ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as unknown as RawPhotoRow[];

  return {
    items: rows.map(mapRow),
    totalCount: Number(countRow?.total ?? 0),
  };
}

export function getPhotoDashboardStats(): PhotoDashboardStats {
  const db = getPhotoDb();
  const counts = db
    .prepare(`
      SELECT
        COUNT(*) as totalPhotos,
        SUM(CASE WHEN gender = 'MALE' THEN 1 ELSE 0 END) as totalMale,
        SUM(CASE WHEN gender = 'FEMALE' THEN 1 ELSE 0 END) as totalFemale,
        SUM(CASE WHEN gender = 'MALE' AND status = 'active' THEN 1 ELSE 0 END) as activeMale,
        SUM(CASE WHEN gender = 'FEMALE' AND status = 'active' THEN 1 ELSE 0 END) as activeFemale,
        SUM(CASE WHEN status = 'disabled' THEN 1 ELSE 0 END) as disabledPhotos,
        SUM(CASE WHEN source_type = 'player_consent' THEN 1 ELSE 0 END) as playerSubmittedCount
      FROM photos
    `)
    .get() as Record<string, number | null> | undefined;

  const profileCounts = db
    .prepare(`
      SELECT
        COUNT(*) as totalProfiles,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as activeProfiles,
        SUM(CASE WHEN gender = 'MALE' AND status = 'active' THEN 1 ELSE 0 END) as activeMaleProfiles,
        SUM(CASE WHEN gender = 'FEMALE' AND status = 'active' THEN 1 ELSE 0 END) as activeFemaleProfiles
      FROM partner_profiles
    `)
    .get() as Record<string, number | null> | undefined;

  const recentRows = db
    .prepare(`SELECT * FROM photos ORDER BY created_at DESC LIMIT 8`)
    .all() as unknown as RawPhotoRow[];

  return {
    totalPhotos: Number(counts?.totalPhotos ?? 0),
    totalMale: Number(counts?.totalMale ?? 0),
    totalFemale: Number(counts?.totalFemale ?? 0),
    activeMale: Number(counts?.activeMale ?? 0),
    activeFemale: Number(counts?.activeFemale ?? 0),
    disabledPhotos: Number(counts?.disabledPhotos ?? 0),
    playerSubmittedCount: Number(counts?.playerSubmittedCount ?? 0),
    totalProfiles: Number(profileCounts?.totalProfiles ?? 0),
    activeProfiles: Number(profileCounts?.activeProfiles ?? 0),
    activeMaleProfiles: Number(profileCounts?.activeMaleProfiles ?? 0),
    activeFemaleProfiles: Number(profileCounts?.activeFemaleProfiles ?? 0),
    recentUploads: recentRows.map(mapRow),
  };
}

export function updatePhotoStatus(id: string, status: PhotoStatus): PhotoRecord | null {
  const db = getPhotoDb();
  const result = db.prepare(`UPDATE photos SET status = ? WHERE id = ?`).run(status, id);
  if (result.changes === 0) return null;
  return getPhotoById(id);
}

export function deletePhotoRecord(id: string): PhotoRecord | null {
  const existing = getPhotoById(id);
  if (!existing) return null;
  const db = getPhotoDb();
  db.prepare(`DELETE FROM photos WHERE id = ?`).run(id);
  return existing;
}

export function getActivePhotosByGender(gender: PhotoGender): PhotoRecord[] {
  const db = getPhotoDb();
  const rows = db
    .prepare(`SELECT * FROM photos WHERE gender = ? AND status = 'active' ORDER BY created_at DESC`)
    .all(gender) as unknown as RawPhotoRow[];
  return rows.map(mapRow);
}

export function getStoredAdminAuth(): StoredAdminAuth | null {
  const db = getPhotoDb();
  const row = db
    .prepare(`SELECT username, password_hash, created_at, updated_at FROM admin_auth WHERE id = 1`)
    .get() as
    | {
        username: string;
        password_hash: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  if (!row) return null;
  return {
    username: row.username,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function claimInitialAdminAuth(username: string, passwordHash: string): boolean {
  const db = getPhotoDb();
  const now = new Date().toISOString();
  const result = db
    .prepare(`
      INSERT OR IGNORE INTO admin_auth (id, username, password_hash, created_at, updated_at)
      VALUES (1, ?, ?, ?, ?)
    `)
    .run(username, passwordHash, now, now);

  return result.changes === 1;
}

function parseJsonStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    }
  } catch {
    // Ignore malformed JSON
  }
  return [];
}

function mapProfileRow(row: RawPartnerProfileRow): PartnerProfileRecord {
  return {
    id: row.id,
    gender: row.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
    photoId: row.photo_id ?? null,
    age: row.age,
    name: row.name,
    personality: row.personality,
    hobby: row.hobby,
    favoriteFood: row.favorite_food,
    interests: parseJsonStringArray(row.interests_json),
    relationshipStyle: row.relationship_style,
    secretInfo: row.secret_info,
    nameBn: typeof row.name_bn === 'string' ? row.name_bn : '',
    personalityBn: typeof row.personality_bn === 'string' ? row.personality_bn : '',
    hobbyBn: typeof row.hobby_bn === 'string' ? row.hobby_bn : '',
    favoriteFoodBn: typeof row.favorite_food_bn === 'string' ? row.favorite_food_bn : '',
    interestsBn: parseJsonStringArray(row.interests_bn_json),
    relationshipStyleBn:
      typeof row.relationship_style_bn === 'string' ? row.relationship_style_bn : '',
    secretInfoBn: typeof row.secret_info_bn === 'string' ? row.secret_info_bn : '',
    enManuallyEdited: row.en_manually_edited === 1,
    status: row.status === 'disabled' ? 'disabled' : 'active',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function insertPartnerProfile(record: PartnerProfileRecord): void {
  const db = getPhotoDb();
  if (SEED_ID_SET.has(record.id)) {
    db.prepare(`DELETE FROM deleted_seed_profiles WHERE id = ?`).run(record.id);
  }
  db.prepare(`
    INSERT INTO partner_profiles (
      id, gender, photo_id, name, age, personality, hobby,
      favorite_food, interests_json, relationship_style, secret_info,
      name_bn, personality_bn, hobby_bn, favorite_food_bn,
      interests_bn_json, relationship_style_bn, secret_info_bn,
      en_manually_edited, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.gender,
    record.photoId,
    record.name,
    record.age,
    record.personality,
    record.hobby,
    record.favoriteFood,
    JSON.stringify(record.interests),
    record.relationshipStyle,
    record.secretInfo,
    record.nameBn,
    record.personalityBn,
    record.hobbyBn,
    record.favoriteFoodBn,
    JSON.stringify(record.interestsBn),
    record.relationshipStyleBn,
    record.secretInfoBn,
    record.enManuallyEdited ? 1 : 0,
    record.status,
    record.createdAt,
    record.updatedAt
  );
}

export function getPartnerProfileById(id: string): PartnerProfileRecord | null {
  const db = getPhotoDb();
  const row = db
    .prepare(`SELECT * FROM partner_profiles WHERE id = ? LIMIT 1`)
    .get(id) as RawPartnerProfileRow | undefined;
  return row ? mapProfileRow(row) : null;
}

export function listPartnerProfiles(options?: {
  gender?: 'ALL' | PhotoGender;
  status?: 'ALL' | PhotoStatus;
  limit?: number;
  offset?: number;
}): { items: PartnerProfileRecord[]; totalCount: number } {
  const db = getPhotoDb();
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (options?.gender && options.gender !== 'ALL') {
    clauses.push('gender = ?');
    params.push(options.gender);
  }
  if (options?.status && options.status !== 'ALL') {
    clauses.push('status = ?');
    params.push(options.status);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.min(200, Math.max(1, options?.limit ?? 150));
  const offset = Math.max(0, options?.offset ?? 0);

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM partner_profiles ${whereSql}`)
    .get(...params) as { total: number } | undefined;

  const rows = db
    .prepare(`
      SELECT * FROM partner_profiles ${whereSql}
      ORDER BY
        CASE
          WHEN id GLOB 'F[0-9][0-9]' THEN 0
          WHEN id GLOB 'M[0-9][0-9]' THEN 1
          ELSE 2
        END ASC,
        CASE
          WHEN id GLOB '[FM][0-9][0-9]' THEN CAST(SUBSTR(id, 2) AS INTEGER)
          ELSE 0
        END ASC,
        updated_at DESC
      LIMIT ? OFFSET ?
    `)
    .all(...params, limit, offset) as unknown as RawPartnerProfileRow[];

  return {
    items: rows.map(mapProfileRow),
    totalCount: Number(countRow?.total ?? 0),
  };
}

export function getActivePartnerProfilesByGender(gender: PhotoGender): PartnerProfileRecord[] {
  const db = getPhotoDb();
  const rows = db
    .prepare(
      `SELECT * FROM partner_profiles WHERE gender = ? AND status = 'active' ORDER BY id ASC`
    )
    .all(gender) as unknown as RawPartnerProfileRow[];
  return rows.map(mapProfileRow);
}

export function updatePartnerProfileRecord(
  id: string,
  patch: {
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
  }
): PartnerProfileRecord | null {
  const db = getPhotoDb();
  const now = new Date().toISOString();
  const result = db
    .prepare(`
      UPDATE partner_profiles
      SET gender = ?, photo_id = ?, name = ?, age = ?, personality = ?,
          hobby = ?, favorite_food = ?, interests_json = ?, relationship_style = ?,
          secret_info = ?, name_bn = ?, personality_bn = ?, hobby_bn = ?,
          favorite_food_bn = ?, interests_bn_json = ?, relationship_style_bn = ?,
          secret_info_bn = ?, en_manually_edited = ?, status = ?, updated_at = ?
      WHERE id = ?
    `)
    .run(
      patch.gender,
      patch.photoId,
      patch.name,
      patch.age,
      patch.personality,
      patch.hobby,
      patch.favoriteFood,
      JSON.stringify(patch.interests),
      patch.relationshipStyle,
      patch.secretInfo,
      patch.nameBn,
      patch.personalityBn,
      patch.hobbyBn,
      patch.favoriteFoodBn,
      JSON.stringify(patch.interestsBn),
      patch.relationshipStyleBn,
      patch.secretInfoBn,
      patch.enManuallyEdited ? 1 : 0,
      patch.status,
      now,
      id
    );

  if (result.changes === 0) return null;
  return getPartnerProfileById(id);
}

export function updatePartnerProfileStatus(
  id: string,
  status: PhotoStatus
): PartnerProfileRecord | null {
  const db = getPhotoDb();
  const now = new Date().toISOString();
  const result = db
    .prepare(`UPDATE partner_profiles SET status = ?, updated_at = ? WHERE id = ?`)
    .run(status, now, id);
  if (result.changes === 0) return null;
  return getPartnerProfileById(id);
}

export function deletePartnerProfileRecord(id: string): boolean {
  const db = getPhotoDb();
  const result = db.prepare(`DELETE FROM partner_profiles WHERE id = ?`).run(id);
  if (result.changes > 0 && SEED_ID_SET.has(id)) {
    db.prepare(
      `INSERT OR IGNORE INTO deleted_seed_profiles (id, deleted_at) VALUES (?, ?)`
    ).run(id, new Date().toISOString());
  }
  return result.changes > 0;
}
