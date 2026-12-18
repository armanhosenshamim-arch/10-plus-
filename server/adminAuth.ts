import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { claimInitialAdminAuth, getStoredAdminAuth } from './photoDb.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const revokedTokens = new Map<string, number>();

export interface AdminSessionClaims {
  username: string;
  jti: string;
  exp: number;
}

export interface AuthenticatedAdminRequest extends Request {
  adminSession?: AdminSessionClaims;
}

function getSigningKey(): Buffer {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SESSION_SECRET;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAdminAuthStatus(): {
  configuredViaEnv: boolean;
  requiresSetup: boolean;
  configuredUsernameHint: string | null;
} {
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    return {
      configuredViaEnv: true,
      requiresSetup: false,
      configuredUsernameHint: null,
    };
  }

  const stored = getStoredAdminAuth();
  return {
    configuredViaEnv: false,
    requiresSetup: !stored,
    configuredUsernameHint: null,
  };
}

export function setupInitialAdmin(usernameRaw: string, passwordRaw: string): {
  ok: boolean;
  error?: string;
} {
  if (process.env.ADMIN_PASSWORD?.trim()) {
    return {
      ok: false,
      error: 'Admin credentials are already configured in environment variables.',
    };
  }

  const username = usernameRaw.trim();
  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: 'Admin username must be between 3 and 40 characters.' };
  }
  if (passwordRaw.length < 8 || passwordRaw.length > 128) {
    return { ok: false, error: 'Admin password must be between 8 and 128 characters.' };
  }

  const hash = hashPassword(passwordRaw);
  const claimed = claimInitialAdminAuth(username, hash);
  if (!claimed) {
    return {
      ok: false,
      error: 'An admin account has already been created. Please sign in.',
    };
  }

  return { ok: true };
}

export function verifyAdminCredentials(usernameRaw: string, passwordRaw: string): {
  valid: boolean;
  username: string;
} {
  const username = usernameRaw.trim();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();

  if (envPassword) {
    const envUsername = process.env.ADMIN_USERNAME?.trim() || 'admin';
    const userOk = safeEqualText(username.toLowerCase(), envUsername.toLowerCase());
    const passOk = safeEqualText(passwordRaw, envPassword);
    return { valid: userOk && passOk, username: envUsername };
  }

  const stored = getStoredAdminAuth();
  if (!stored) {
    return { valid: false, username: '' };
  }

  const userOk = safeEqualText(username.toLowerCase(), stored.username.toLowerCase());
  const passOk = verifyPasswordHash(passwordRaw, stored.passwordHash);
  return { valid: userOk && passOk, username: stored.username };
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
}

export function createAdminBearerToken(username: string): { token: string; expiresAt: string } {
  const exp = Date.now() + SESSION_TTL_MS;
  const claims: AdminSessionClaims = {
    username,
    jti: crypto.randomUUID(),
    exp,
  };
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('base64url');

  return {
    token: `${payloadB64}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyAdminBearerToken(token: string): AdminSessionClaims | null {
  pruneRevokedTokens();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('base64url');

  if (!safeEqualText(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as AdminSessionClaims;
    if (!parsed || typeof parsed.username !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    if (revokedTokens.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function revokeAdminBearerToken(token: string): void {
  const claims = verifyAdminBearerToken(token);
  if (claims) {
    revokedTokens.set(claims.jti, claims.exp);
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return token || null;
}

export function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }

  const claims = verifyAdminBearerToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }

  req.adminSession = claims;
  next();
}
