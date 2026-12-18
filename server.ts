import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  AuthenticatedAdminRequest,
  createAdminBearerToken,
  extractBearerToken,
  getAdminAuthStatus,
  requireAdminAuth,
  revokeAdminBearerToken,
  setupInitialAdmin,
  verifyAdminCredentials,
} from './server/adminAuth.ts';
import {
  PartnerProfileRecord,
  PhotoGender,
  PhotoRecord,
  getPhotoDb,
  seedDefaultPartnerProfiles,
} from './server/photoDb.ts';
import {
  createAdminPartnerProfile,
  deleteAdminPartnerProfile,
  editAdminPartnerProfile,
  issueProfileSecretToken,
  issueTransientSecretToken,
  listAdminPartnerProfiles,
  resolveSecretFromToken,
  selectRandomAdminPartner,
  setAdminPartnerProfileStatus,
} from './server/partnerProfileService.ts';
import {
  deletePhotoById,
  deletePlayerPhotoByToken,
  getAdminDashboardSummary,
  getPhotoMetadata,
  getRandomActivePhotoForGame,
  listAdminPhotos,
  readPhotoAssetBytes,
  setPhotoStatus,
  uploadAdminPhoto,
  uploadConsentedPlayerPhoto,
} from './server/photoService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface PartnerGenerateBody {
  playerGender?: unknown;
  targetPartnerGender?: unknown;
  countryCode?: unknown;
  countryName?: unknown;
  excludePhotoIds?: unknown;
  excludePhotoUrls?: unknown;
  excludeProfileIds?: unknown;
  excludeNames?: unknown;
  randomSeed?: unknown;
}

interface GeneratedPartnerPayload {
  profileId: string | null;
  profileSource: 'admin' | 'generated';
  gender: PhotoGender;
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
  nameBn: string;
  personalityBn: string;
  interestsBn: string[];
  hobbyBn: string;
  favoriteFoodBn: string;
  relationshipStyleBn: string;
  hasSecret: boolean;
  secretToken: string;
  photoSource: string;
  countryMatch: 'exact' | 'pool';
  resolvedCountryCode: string;
  resolvedCountryName: string;
}

const COUNTRY_NAME_MAP: Record<string, string> = {
  BD: 'Bangladesh',
  IN: 'India',
  PK: 'Pakistan',
  NP: 'Nepal',
  LK: 'Sri Lanka',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  MY: 'Malaysia',
  SG: 'Singapore',
};

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function parseGenderParam(raw: unknown): PhotoGender | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase();
  if (upper === 'MALE' || upper === 'FEMALE') return upper;
  return null;
}

function parseCsvList(raw: unknown, maxItems = 60): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string').slice(0, maxItems);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

function resolveCountryFromRequest(
  req: express.Request,
  bodyCountryCode: unknown,
  bodyCountryName: unknown
): { countryCode: string; countryName: string } {
  const headerCountry =
    sanitizeShortText(req.headers['cf-ipcountry'], 4).toUpperCase() ||
    sanitizeShortText(req.headers['x-appengine-country'], 4).toUpperCase() ||
    sanitizeShortText(req.headers['x-country-code'], 4).toUpperCase();

  const clientCode = sanitizeShortText(bodyCountryCode, 4).toUpperCase();
  const validCodeRegex = /^[A-Z]{2}$/;

  let finalCode = 'BD';
  if (validCodeRegex.test(clientCode) && clientCode !== 'ZZ' && clientCode !== 'XX') {
    finalCode = clientCode;
  } else if (validCodeRegex.test(headerCountry) && headerCountry !== 'ZZ' && headerCountry !== 'XX') {
    finalCode = headerCountry;
  }

  const finalName =
    COUNTRY_NAME_MAP[finalCode] ||
    sanitizeShortText(bodyCountryName, 40) ||
    'Bangladesh';

  return { countryCode: finalCode, countryName: finalName };
}

function serializeAdminPhoto(record: PhotoRecord) {
  return {
    id: record.id,
    gender: record.gender,
    countryCode: record.countryCode,
    storageDriver: record.storageDriver,
    storageKey: record.storageKey,
    previewUrl:
      record.storageDriver === 'local'
        ? `/api/admin/photos/${encodeURIComponent(record.id)}/file`
        : record.imageUrl,
    publicUrl: record.imageUrl,
    mimeType: record.mimeType,
    byteSize: record.byteSize,
    sourceType: record.sourceType,
    status: record.status,
    consentConfirmed: record.consentConfirmed,
    createdAt: record.createdAt,
  };
}

function serializeAdminProfile(
  record: PartnerProfileRecord,
  linkedPhoto: PhotoRecord | null = null
) {
  const photo = linkedPhoto ?? (record.photoId ? getPhotoMetadata(record.photoId) : null);
  return {
    id: record.id,
    gender: record.gender,
    photoId: record.photoId,
    photoPreviewUrl: photo
      ? photo.storageDriver === 'local'
        ? `/api/admin/photos/${encodeURIComponent(photo.id)}/file`
        : photo.imageUrl
      : null,
    photoStatus: photo?.status ?? null,
    name: record.name,
    age: record.age,
    personality: record.personality,
    hobby: record.hobby,
    favoriteFood: record.favoriteFood,
    interests: record.interests,
    relationshipStyle: record.relationshipStyle,
    secretInfo: record.secretInfo,
    nameBn: record.nameBn,
    personalityBn: record.personalityBn,
    hobbyBn: record.hobbyBn,
    favoriteFoodBn: record.favoriteFoodBn,
    interestsBn: record.interestsBn,
    relationshipStyleBn: record.relationshipStyleBn,
    secretInfoBn: record.secretInfoBn,
    enManuallyEdited: record.enManuallyEdited,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function getRequestSelfOrigins(req: express.Request): Set<string> {
  const selfOrigins = new Set<string>();
  const forwardedHost = sanitizeShortText(req.headers['x-forwarded-host'], 120);
  const host = forwardedHost || sanitizeShortText(req.headers.host, 120);
  const forwardedProto = sanitizeShortText(req.headers['x-forwarded-proto'], 16)
    .split(',')[0]
    ?.trim();

  if (host) {
    if (forwardedProto === 'http' || forwardedProto === 'https') {
      selfOrigins.add(`${forwardedProto}://${host}`);
    }
    selfOrigins.add(`https://${host}`);
    selfOrigins.add(`http://${host}`);
  }

  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl !== 'MY_APP_URL') {
    try {
      selfOrigins.add(new URL(appUrl).origin);
    } catch {
      // Ignore invalid APP_URL
    }
  }

  return selfOrigins;
}

function isSafeDevOrigin(origin: string, allowMobileWebView: boolean): boolean {
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(origin)) {
    return true;
  }
  if (allowMobileWebView && /^capacitor:\/\/localhost$/i.test(origin)) {
    return true;
  }
  return false;
}

function applyOriginCors(
  req: express.Request,
  res: express.Response,
  envVarName: 'CORS_ALLOWED_ORIGIN' | 'ADMIN_ALLOWED_ORIGIN',
  allowWildcard: boolean
): boolean {
  const origin = req.headers.origin;
  const rawList = process.env[envVarName]?.trim() || '';

  if (origin) {
    const selfOrigins = getRequestSelfOrigins(req);
    if (selfOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else if (allowWildcard && rawList === '*') {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (rawList) {
      const allowed = rawList
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && s !== '*');
      if (allowed.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      }
    } else if (!IS_PRODUCTION && isSafeDevOrigin(origin, allowWildcard)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Photo-Delete-Token'
  );
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

async function startServer() {
  // Initialize SQLite photo database, apply additive migrations, and safely seed F01-F20 / M01-M20
  getPhotoDb();
  seedDefaultPartnerProfiles();

  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Public Game API CORS (for standalone Android APK / Capacitor connecting to deployed backend)
  app.use(['/api/health', '/api/photos', '/api/partner'], (req, res, next) => {
    if (applyOriginCors(req, res, 'CORS_ALLOWED_ORIGIN', true)) return;
    next();
  });

  // Strict Admin API CORS (never allows wildcard *)
  app.use('/api/admin', (req, res, next) => {
    if (applyOriginCors(req, res, 'ADMIN_ALLOWED_ORIGIN', false)) return;
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // =========================================================================
  // ADMIN AUTHENTICATION ROUTES
  // =========================================================================

  app.get('/api/admin/auth/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const username = sanitizeShortText(req.body?.username, 40) || 'admin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const result = setupInitialAdmin(username, password);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    const session = createAdminBearerToken(username);
    res.status(201).json({
      username,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const username = sanitizeShortText(req.body?.username, 40) || 'admin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const status = getAdminAuthStatus();
    if (status.requiresSetup) {
      res.status(409).json({
        error: 'Initial admin setup is required before signing in.',
        code: 'SETUP_REQUIRED',
      });
      return;
    }

    const check = verifyAdminCredentials(username, password);
    if (!check.valid) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const session = createAdminBearerToken(check.username);
    res.json({
      username: check.username,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/auth/logout', requireAdminAuth, (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokeAdminBearerToken(token);
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // ADMIN PHOTO MANAGEMENT ROUTES (Protected by Bearer Auth)
  // =========================================================================

  app.get('/api/admin/dashboard', requireAdminAuth, (_req: AuthenticatedAdminRequest, res) => {
    const stats = getAdminDashboardSummary();
    res.json({
      ...stats,
      recentUploads: stats.recentUploads.map(serializeAdminPhoto),
    });
  });

  app.get('/api/admin/photos', requireAdminAuth, (req, res) => {
    const rawGender = typeof req.query.gender === 'string' ? req.query.gender.toUpperCase() : 'ALL';
    const gender: 'ALL' | PhotoGender =
      rawGender === 'MALE' || rawGender === 'FEMALE' ? rawGender : 'ALL';

    const rawStatus = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : 'all';
    const status: 'ALL' | 'active' | 'disabled' =
      rawStatus === 'active' || rawStatus === 'disabled' ? rawStatus : 'ALL';

    const limit = Number(req.query.limit) || 100;
    const offset = Number(req.query.offset) || 0;

    const list = listAdminPhotos({ gender, status, limit, offset });
    res.json({
      items: list.items.map(serializeAdminPhoto),
      totalCount: list.totalCount,
    });
  });

  app.get('/api/admin/photos/:id/file', requireAdminAuth, async (req, res) => {
    const id = String(req.params.id ?? '');
    const record = getPhotoMetadata(id);
    if (!record) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }

    if (record.storageDriver !== 'local') {
      res.redirect(302, record.imageUrl);
      return;
    }

    const bytes = await readPhotoAssetBytes(record);
    if (!bytes) {
      res.status(404).json({ error: 'Photo file missing from storage.' });
      return;
    }

    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(bytes);
  });

  app.post('/api/admin/photos/upload', requireAdminAuth, async (req, res) => {
    const gender = parseGenderParam(req.body?.gender);
    if (!gender) {
      res.status(400).json({ error: 'Gender pool must be MALE or FEMALE.' });
      return;
    }

    const countryCode = sanitizeShortText(req.body?.countryCode, 4) || 'BD';
    try {
      const record = await uploadAdminPhoto({
        gender,
        countryCode,
        imageDataUrl: req.body?.imageDataUrl,
      });
      res.status(201).json({ photo: serializeAdminPhoto(record) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload photo.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/admin/photos/:id/enable', requireAdminAuth, (req, res) => {
    const updated = setPhotoStatus(String(req.params.id ?? ''), 'active');
    if (!updated) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ photo: serializeAdminPhoto(updated) });
  });

  app.patch('/api/admin/photos/:id/disable', requireAdminAuth, (req, res) => {
    const updated = setPhotoStatus(String(req.params.id ?? ''), 'disabled');
    if (!updated) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ photo: serializeAdminPhoto(updated) });
  });

  app.delete('/api/admin/photos/:id', requireAdminAuth, async (req, res) => {
    const deleted = await deletePhotoById(String(req.params.id ?? ''));
    if (!deleted) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // ADMIN FICTIONAL PARTNER PROFILE ROUTES (Protected by Bearer Auth)
  // =========================================================================

  app.get('/api/admin/profiles', requireAdminAuth, (req, res) => {
    const rawGender = typeof req.query.gender === 'string' ? req.query.gender.toUpperCase() : 'ALL';
    const gender: 'ALL' | PhotoGender =
      rawGender === 'MALE' || rawGender === 'FEMALE' ? rawGender : 'ALL';

    const rawStatus = typeof req.query.status === 'string' ? req.query.status.toLowerCase() : 'all';
    const status: 'ALL' | 'active' | 'disabled' =
      rawStatus === 'active' || rawStatus === 'disabled' ? rawStatus : 'ALL';

    const limit = Number(req.query.limit) || 150;
    const offset = Number(req.query.offset) || 0;

    const list = listAdminPartnerProfiles({ gender, status, limit, offset });
    res.json({
      items: list.items.map((item) => serializeAdminProfile(item, item.photo)),
      totalCount: list.totalCount,
    });
  });

  app.post('/api/admin/profiles', requireAdminAuth, (req, res) => {
    try {
      const created = createAdminPartnerProfile(req.body ?? {});
      res.status(201).json({ profile: serializeAdminProfile(created) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create partner profile.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/admin/profiles/:id', requireAdminAuth, (req, res) => {
    try {
      const updated = editAdminPartnerProfile(String(req.params.id ?? ''), req.body ?? {});
      if (!updated) {
        res.status(404).json({ error: 'Partner profile not found.' });
        return;
      }
      res.json({ profile: serializeAdminProfile(updated) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update partner profile.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/admin/profiles/:id/enable', requireAdminAuth, (req, res) => {
    const updated = setAdminPartnerProfileStatus(String(req.params.id ?? ''), 'active');
    if (!updated) {
      res.status(404).json({ error: 'Partner profile not found.' });
      return;
    }
    res.json({ profile: serializeAdminProfile(updated) });
  });

  app.patch('/api/admin/profiles/:id/disable', requireAdminAuth, (req, res) => {
    const updated = setAdminPartnerProfileStatus(String(req.params.id ?? ''), 'disabled');
    if (!updated) {
      res.status(404).json({ error: 'Partner profile not found.' });
      return;
    }
    res.json({ profile: serializeAdminProfile(updated) });
  });

  app.delete('/api/admin/profiles/:id', requireAdminAuth, (req, res) => {
    const deleted = deleteAdminPartnerProfile(String(req.params.id ?? ''));
    if (!deleted) {
      res.status(404).json({ error: 'Partner profile not found.' });
      return;
    }
    res.json({ ok: true });
  });

  /**
   * Admin-only automatic Bengali -> English translation helper.
   * Translates only the non-empty Bengali fields sent in the request and never
   * writes directly to the database, so manually edited English text can be preserved.
   */
  app.post('/api/admin/profiles/translate', requireAdminAuth, async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server for automatic translation.',
        code: 'TRANSLATION_UNAVAILABLE',
      });
      return;
    }

    const raw = (req.body ?? {}) as Record<string, unknown>;
    const bnPayload: Record<string, string | string[]> = {};

    const nameBn = sanitizeShortText(raw.nameBn, 80);
    if (nameBn) bnPayload.name = nameBn;

    const personalityBn = typeof raw.personalityBn === 'string' ? raw.personalityBn.trim().slice(0, 420) : '';
    if (personalityBn) bnPayload.personality = personalityBn;

    const hobbyBn = sanitizeShortText(raw.hobbyBn, 180);
    if (hobbyBn) bnPayload.hobby = hobbyBn;

    const favoriteFoodBn = sanitizeShortText(raw.favoriteFoodBn, 180);
    if (favoriteFoodBn) bnPayload.favoriteFood = favoriteFoodBn;

    const relationshipStyleBn =
      typeof raw.relationshipStyleBn === 'string' ? raw.relationshipStyleBn.trim().slice(0, 360) : '';
    if (relationshipStyleBn) bnPayload.relationshipStyle = relationshipStyleBn;

    const secretInfoBn =
      typeof raw.secretInfoBn === 'string' ? raw.secretInfoBn.trim().slice(0, 520) : '';
    if (secretInfoBn) bnPayload.secretInfo = secretInfoBn;

    if (Array.isArray(raw.interestsBn)) {
      const cleaned = raw.interestsBn
        .map((i) => sanitizeShortText(i, 80))
        .filter(Boolean)
        .slice(0, 8);
      if (cleaned.length > 0) bnPayload.interests = cleaned;
    } else if (typeof raw.interestsBn === 'string' && raw.interestsBn.trim()) {
      const cleaned = raw.interestsBn
        .split(/[,،]/)
        .map((i) => sanitizeShortText(i, 80))
        .filter(Boolean)
        .slice(0, 8);
      if (cleaned.length > 0) bnPayload.interests = cleaned;
    }

    if (Object.keys(bnPayload).length === 0) {
      res.status(400).json({ error: 'Provide at least one Bengali field to translate.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `Translate the following fictional party-game partner profile fields from Bengali (bn) into natural, warm, concise English (en). ` +
          `Transliterate personal names accurately into standard English spelling (e.g. "তাসনিম আরা" -> "Tasnim Ara"). ` +
          `Return ONLY valid JSON matching the schema with empty strings/arrays for any field omitted from the input.\n\n` +
          `Input JSON:\n${JSON.stringify(bnPayload)}`,
        config: {
          systemInstruction:
            'You are a precise Bengali-to-English translator for lighthearted fictional party game profiles. ' +
            'Preserve meaning, tone, and proper-noun spelling accurately without adding extra commentary.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              personality: { type: Type.STRING },
              hobby: { type: Type.STRING },
              favoriteFood: { type: Type.STRING },
              interests: { type: Type.ARRAY, items: { type: Type.STRING } },
              relationshipStyle: { type: Type.STRING },
              secretInfo: { type: Type.STRING },
            },
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty translation response returned.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        name?: unknown;
        personality?: unknown;
        hobby?: unknown;
        favoriteFood?: unknown;
        interests?: unknown;
        relationshipStyle?: unknown;
        secretInfo?: unknown;
      };

      const translated: Record<string, string | string[]> = {};
      if (bnPayload.name && typeof parsed.name === 'string' && parsed.name.trim()) {
        translated.name = sanitizeShortText(parsed.name, 64);
      }
      if (bnPayload.personality && typeof parsed.personality === 'string' && parsed.personality.trim()) {
        translated.personality = parsed.personality.trim().slice(0, 320);
      }
      if (bnPayload.hobby && typeof parsed.hobby === 'string' && parsed.hobby.trim()) {
        translated.hobby = sanitizeShortText(parsed.hobby, 140);
      }
      if (bnPayload.favoriteFood && typeof parsed.favoriteFood === 'string' && parsed.favoriteFood.trim()) {
        translated.favoriteFood = sanitizeShortText(parsed.favoriteFood, 140);
      }
      if (
        bnPayload.relationshipStyle &&
        typeof parsed.relationshipStyle === 'string' &&
        parsed.relationshipStyle.trim()
      ) {
        translated.relationshipStyle = parsed.relationshipStyle.trim().slice(0, 280);
      }
      if (bnPayload.secretInfo && typeof parsed.secretInfo === 'string' && parsed.secretInfo.trim()) {
        translated.secretInfo = parsed.secretInfo.trim().slice(0, 420);
      }
      if (bnPayload.interests && Array.isArray(parsed.interests)) {
        const cleaned = parsed.interests
          .map((i) => sanitizeShortText(i, 60))
          .filter(Boolean)
          .slice(0, 8);
        if (cleaned.length > 0) translated.interests = cleaned;
      }

      res.json({ translated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Automatic translation failed.';
      res.status(502).json({ error: msg });
    }
  });

  // =========================================================================
  // REUSABLE GAME PHOTO SERVICE ROUTES (Public Game Read / Consented Submit)
  // Never exposes full database list or admin controls.
  // =========================================================================

  const handleRandomPhotoRequest = (forcedGender: PhotoGender | null) => {
    return (req: express.Request, res: express.Response) => {
      const gender = forcedGender ?? parseGenderParam(req.query.gender);
      if (!gender) {
        res.status(400).json({ error: 'Valid gender parameter (MALE or FEMALE) is required.' });
        return;
      }

      const { countryCode } = resolveCountryFromRequest(req, req.query.countryCode, undefined);
      const excludeIds = parseCsvList(req.query.excludeIds);
      const excludeUrls = parseCsvList(req.query.excludeUrls);

      const picked = getRandomActivePhotoForGame({
        gender,
        countryCode,
        excludeIds,
        excludeUrls,
      });

      if (!picked) {
        res.status(404).json({
          code: 'NO_PHOTOS_AVAILABLE',
          error: 'No partner photos are available yet. Please try again later.',
        });
        return;
      }

      res.json(picked);
    };
  };

  app.get('/api/photos/random/male', handleRandomPhotoRequest('MALE'));
  app.get('/api/photos/random/female', handleRandomPhotoRequest('FEMALE'));
  app.get('/api/photos/random', handleRandomPhotoRequest(null));

  app.get('/api/photos/file/:id', async (req, res) => {
    const record = getPhotoMetadata(String(req.params.id ?? ''));
    if (!record || record.status !== 'active') {
      res.status(404).json({ error: 'Photo is not available.' });
      return;
    }

    if (record.storageDriver !== 'local') {
      res.redirect(302, record.imageUrl);
      return;
    }

    const bytes = await readPhotoAssetBytes(record);
    if (!bytes) {
      res.status(404).json({ error: 'Photo file not found.' });
      return;
    }

    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(bytes);
  });

  app.post('/api/photos/player-submit', async (req, res) => {
    const gender = parseGenderParam(req.body?.gender);
    if (!gender) {
      res.status(400).json({ error: 'Valid gender (MALE or FEMALE) is required.' });
      return;
    }

    const consentConfirmed = req.body?.consentAccepted === true;
    if (!consentConfirmed) {
      res.status(400).json({
        error: 'Explicit player consent is required before saving a photo to the game database.',
      });
      return;
    }

    const { countryCode } = resolveCountryFromRequest(req, req.body?.countryCode, undefined);
    try {
      const uploaded = await uploadConsentedPlayerPhoto({
        gender,
        countryCode,
        imageDataUrl: req.body?.imageDataUrl,
        consentConfirmed: true,
      });
      res.status(201).json(uploaded);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save player photo.';
      res.status(400).json({ error: msg });
    }
  });

  app.delete('/api/photos/player-submit/:id', async (req, res) => {
    const headerToken = req.headers['x-photo-delete-token'];
    const deleteToken =
      (typeof headerToken === 'string' ? headerToken.trim() : '') ||
      (typeof req.body?.deleteToken === 'string' ? req.body.deleteToken.trim() : '');

    const outcome = await deletePlayerPhotoByToken(String(req.params.id ?? ''), deleteToken);
    if (outcome === 'not_found') {
      res.status(404).json({ error: 'Submitted photo not found or already deleted.' });
      return;
    }
    if (outcome === 'forbidden') {
      res.status(403).json({ error: 'Invalid photo deletion token.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // LIFE PARTNER GAME RESULT ENDPOINTS
  // Uses ONLY our own active real-photo database + admin-managed profiles
  // (or unique generated fictional text when no admin profile is queued).
  // Secret Information is kept server-side until rewarded ad completion.
  // =========================================================================

  app.post('/api/partner/generate', async (req, res) => {
    const body = (req.body ?? {}) as PartnerGenerateBody;
    const playerGender = parseGenderParam(body.playerGender);
    if (!playerGender) {
      res.status(400).json({ error: 'Please select a valid gender (MALE or FEMALE).' });
      return;
    }

    const expectedOpposite: PhotoGender = playerGender === 'MALE' ? 'FEMALE' : 'MALE';
    const requestedTarget = parseGenderParam(body.targetPartnerGender);
    const targetPartnerGender: PhotoGender = requestedTarget ?? expectedOpposite;

    const variationNum =
      typeof body.randomSeed === 'number' && Number.isFinite(body.randomSeed)
        ? Math.abs(Math.round(body.randomSeed)) % 1_000_000
        : Math.floor(Math.random() * 1_000_000);

    const excludePhotoIds = parseCsvList(body.excludePhotoIds);
    const excludePhotoUrls = parseCsvList(body.excludePhotoUrls);
    const excludeProfileIds = parseCsvList(body.excludeProfileIds);
    const excludeNames = parseCsvList(body.excludeNames, 30)
      .map((n) => sanitizeShortText(n, 48))
      .filter(Boolean);

    const { countryCode, countryName } = resolveCountryFromRequest(
      req,
      body.countryCode,
      body.countryName
    );

    const ai = createGeminiClient();

    // 1. Prefer active admin-managed fictional partner profiles paired with active real photos.
    const adminMatch = selectRandomAdminPartner({
      targetGender: targetPartnerGender,
      countryCode,
      excludeProfileIds,
      excludePhotoIds,
      excludePhotoUrls,
      allowFallbackToUnseenPhotos: Boolean(ai),
    });

    if (adminMatch) {
      const secretToken = issueProfileSecretToken(adminMatch.profile.id);
      const prof = adminMatch.profile;
      const payload: GeneratedPartnerPayload = {
        profileId: prof.id,
        profileSource: 'admin',
        gender: prof.gender,
        hasPhoto: Boolean(adminMatch.photo),
        photoId: adminMatch.photo?.photoId ?? null,
        portraitUrl: adminMatch.photo?.imageUrl ?? null,
        age: prof.age,
        name: prof.name,
        personality: prof.personality,
        interests: prof.interests,
        hobby: prof.hobby,
        favoriteFood: prof.favoriteFood,
        relationshipStyle: prof.relationshipStyle,
        nameBn: prof.nameBn || prof.name,
        personalityBn: prof.personalityBn || prof.personality,
        interestsBn: prof.interestsBn.length > 0 ? prof.interestsBn : prof.interests,
        hobbyBn: prof.hobbyBn || prof.hobby,
        favoriteFoodBn: prof.favoriteFoodBn || prof.favoriteFood,
        relationshipStyleBn: prof.relationshipStyleBn || prof.relationshipStyle,
        hasSecret: true,
        secretToken,
        photoSource: adminMatch.photo ? 'Curated Game Photo Pool' : 'Placeholder Avatar',
        countryMatch: adminMatch.photo?.countryMatch ?? 'pool',
        resolvedCountryCode: countryCode,
        resolvedCountryName: countryName,
      };
      res.json(payload);
      return;
    }

    // 2. Otherwise select ONE random ACTIVE real photo from our own database pool.
    //    Never fall back to external APIs or AI-generated faces.
    const selectedPhoto = getRandomActivePhotoForGame({
      gender: targetPartnerGender,
      countryCode,
      excludeIds: excludePhotoIds,
      excludeUrls: excludePhotoUrls,
    });

    if (!selectedPhoto) {
      res.status(404).json({
        code: 'NO_PHOTOS_AVAILABLE',
        error: 'No partner photos are available yet. Please try again later.',
      });
      return;
    }

    // 3. Generate unique fictional game profile + unique locked fictional secret.
    if (!ai) {
      res.status(503).json({
        error:
          'No active admin partner profiles found for this pool, and GEMINI_API_KEY is not configured. Add profiles in the Admin Panel or configure GEMINI_API_KEY.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    let profileText: {
      name: string;
      age: number;
      personality: string;
      interests: string[];
      hobby: string;
      favoriteFood: string;
      relationshipStyle: string;
      secretInfo: string;
    };

    const avoidNamesClause =
      excludeNames.length > 0
        ? ` Do NOT reuse any of these previously shown fictional names: ${excludeNames.join(', ')}.`
        : '';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          `Create one unique, lighthearted FICTIONAL GAME PROFILE for a party entertainment app (variation #${variationNum}). ` +
          `Region theme: ${countryName}. Target fictional partner gender: ${targetPartnerGender}. ` +
          `Fictional adult age integer between 22 and 36.${avoidNamesClause} ` +
          `Also invent one completely unique, playful FICTIONAL SECRET (e.g., a quirky hidden habit, secret romantic trait, secret funny fact, or secret hidden hobby). ` +
          `Never claim to know any real person's identity, never imply real private info about any photographed person, and never use celebrity names.`,
        config: {
          systemInstruction:
            'You generate lighthearted fictional character profiles for an entertainment party game. ' +
            'Strictly follow these rules: ' +
            '1) Always invent a distinct fictional adult aged 22 to 36 (never a minor). ' +
            '2) Never use real celebrity names or claim real-world facts about any photographed person. ' +
            '3) Fit the cultural region warmly (e.g. Bengali/Bangladeshi everyday names and foods when region is Bangladesh). ' +
            '4) Make secretInfo clearly playful, lighthearted, charming, and unique to this character.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: 'Unique fictional everyday full name.' },
              age: { type: Type.INTEGER, description: 'Fictional adult age (22 to 36).' },
              personality: { type: Type.STRING, description: '1-2 playful sentences.' },
              interests: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise everyday interests.',
              },
              hobby: { type: Type.STRING, description: 'A fun hobby.' },
              favoriteFood: { type: Type.STRING, description: 'Favorite meal or dish.' },
              relationshipStyle: {
                type: Type.STRING,
                description: '1-sentence lighthearted relationship vibe.',
              },
              secretInfo: {
                type: Type.STRING,
                description:
                  '1-2 playful sentences revealing a unique fictional secret (quirky habit, hidden romantic trait, secret hobby, or funny fact).',
              },
            },
            required: [
              'name',
              'age',
              'personality',
              'interests',
              'hobby',
              'favoriteFood',
              'relationshipStyle',
              'secretInfo',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty profile response returned from Gemini API.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<
        GeneratedPartnerPayload & { secretInfo?: unknown }
      >;
      const clampedAge =
        typeof parsed.age === 'number' && Number.isFinite(parsed.age)
          ? Math.min(36, Math.max(22, Math.round(parsed.age)))
          : 25;

      profileText = {
        name: sanitizeShortText(parsed.name, 48) || 'Fictional Character',
        age: clampedAge,
        personality:
          sanitizeShortText(parsed.personality, 240) ||
          'Warm, witty, and always brings great snacks to every hangout.',
        interests:
          Array.isArray(parsed.interests) && parsed.interests.length > 0
            ? parsed.interests
                .map((item) => sanitizeShortText(item, 40))
                .filter(Boolean)
                .slice(0, 4)
            : ['Tea talks', 'Music', 'Travel'],
        hobby: sanitizeShortText(parsed.hobby, 100) || 'Weekend cafe hopping',
        favoriteFood: sanitizeShortText(parsed.favoriteFood, 100) || 'Homemade comfort food',
        relationshipStyle:
          sanitizeShortText(parsed.relationshipStyle, 200) ||
          'Playful best-friend energy with thoughtful communication.',
        secretInfo:
          sanitizeShortText(parsed.secretInfo, 320) ||
          'Secretly writes dramatic movie reviews in a private notebook after every weekend watch.',
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate fictional profile.';
      res.status(502).json({ error: message, code: 'PROFILE_API_FAILED' });
      return;
    }

    const secretToken = issueTransientSecretToken(profileText.secretInfo, profileText.secretInfo);
    const payload: GeneratedPartnerPayload = {
      profileId: null,
      profileSource: 'generated',
      gender: targetPartnerGender,
      hasPhoto: true,
      photoId: selectedPhoto.photoId,
      portraitUrl: selectedPhoto.imageUrl,
      age: profileText.age,
      name: profileText.name,
      personality: profileText.personality,
      interests: profileText.interests,
      hobby: profileText.hobby,
      favoriteFood: profileText.favoriteFood,
      relationshipStyle: profileText.relationshipStyle,
      nameBn: profileText.name,
      personalityBn: profileText.personality,
      interestsBn: profileText.interests,
      hobbyBn: profileText.hobby,
      favoriteFoodBn: profileText.favoriteFood,
      relationshipStyleBn: profileText.relationshipStyle,
      hasSecret: true,
      secretToken,
      photoSource: 'Curated Game Photo Pool',
      countryMatch: selectedPhoto.countryMatch,
      resolvedCountryCode: countryCode,
      resolvedCountryName: countryName,
    };

    res.json(payload);
  });

  app.post('/api/partner/reveal-secret', (req, res) => {
    const secretToken = typeof req.body?.secretToken === 'string' ? req.body.secretToken.trim() : '';
    const rewardConfirmed = req.body?.rewardConfirmed === true;

    if (!rewardConfirmed) {
      res.status(403).json({
        error: 'Watch the full rewarded ad to unlock this secret.',
        code: 'REWARD_NOT_CONFIRMED',
      });
      return;
    }

    if (!secretToken) {
      res.status(400).json({ error: 'Missing secret unlock token.' });
      return;
    }

    const resolved = resolveSecretFromToken(secretToken);
    if (!resolved) {
      res.status(404).json({
        error: 'This secret token expired or is no longer available. Draw a new match to unlock.',
        code: 'SECRET_UNAVAILABLE',
      });
      return;
    }

    res.json({
      secretInfo: resolved.secretInfo,
      secretInfoBn: resolved.secretInfoBn,
    });
  });

  // =========================================================================
  // STATIC / SPA ROUTING FOR BOTH GAME APP (/) AND ADMIN WEBSITE (/admin)
  // =========================================================================

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(['/admin', '/admin/'], async (req, res, next) => {
      try {
        const adminHtmlPath = path.resolve(__dirname, 'admin.html');
        const template = await fs.readFile(adminHtmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).setHeader('Content-Type', 'text/html').end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(['/admin', '/admin/*path'], (_req, res) => {
      res.sendFile(path.join(distDir, 'admin.html'));
    });
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
