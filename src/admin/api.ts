import {
  AdminAuthStatus,
  AdminDashboardStats,
  AdminPartnerProfile,
  AdminPartnerProfilePayload,
  AdminPhotoGender,
  AdminPhotoItem,
  AdminPhotoStatus,
  AdminProfileTranslationInput,
  AdminProfileTranslationResult,
  AdminSession,
} from './types';

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/auth/status');
  return parseJsonOrThrow<AdminAuthStatus>(res);
}

export async function setupFirstAdmin(username: string, password: string): Promise<AdminSession> {
  const res = await fetch('/api/admin/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonOrThrow<AdminSession>(res);
}

export async function loginAdmin(username: string, password: string): Promise<AdminSession> {
  const res = await fetch('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonOrThrow<AdminSession>(res);
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/auth/logout', {
    method: 'POST',
    headers: authHeaders(token),
  }).catch(() => {
    // Best-effort token revocation
  });
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardStats> {
  const res = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<AdminDashboardStats>(res);
}

export async function fetchAdminPhotos(
  token: string,
  filters: { gender: 'ALL' | AdminPhotoGender; status: 'ALL' | AdminPhotoStatus; limit?: number }
): Promise<{ items: AdminPhotoItem[]; totalCount: number }> {
  const url = new URL('/api/admin/photos', window.location.origin);
  url.searchParams.set('gender', filters.gender);
  url.searchParams.set('status', filters.status);
  url.searchParams.set('limit', String(filters.limit ?? 150));

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{ items: AdminPhotoItem[]; totalCount: number }>(res);
}

export async function uploadAdminPhotoFile(
  token: string,
  params: { gender: AdminPhotoGender; countryCode: string; imageDataUrl: string }
): Promise<AdminPhotoItem> {
  const res = await fetch('/api/admin/photos/upload', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ photo: AdminPhotoItem }>(res);
  return data.photo;
}

export async function setAdminPhotoEnabled(
  token: string,
  id: string,
  enabled: boolean
): Promise<AdminPhotoItem> {
  const action = enabled ? 'enable' : 'disable';
  const res = await fetch(`/api/admin/photos/${encodeURIComponent(id)}/${action}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonOrThrow<{ photo: AdminPhotoItem }>(res);
  return data.photo;
}

export async function deleteAdminPhoto(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/photos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

// =========================================================================
// FICTIONAL PARTNER PROFILES API
// =========================================================================

export async function fetchAdminProfiles(
  token: string,
  filters: { gender: 'ALL' | AdminPhotoGender; status: 'ALL' | AdminPhotoStatus }
): Promise<{ items: AdminPartnerProfile[]; totalCount: number }> {
  const url = new URL('/api/admin/profiles', window.location.origin);
  url.searchParams.set('gender', filters.gender);
  url.searchParams.set('status', filters.status);
  url.searchParams.set('limit', '150');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<{ items: AdminPartnerProfile[]; totalCount: number }>(res);
}

export async function createAdminProfile(
  token: string,
  payload: AdminPartnerProfilePayload
): Promise<AdminPartnerProfile> {
  const res = await fetch('/api/admin/profiles', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ profile: AdminPartnerProfile }>(res);
  return data.profile;
}

export async function updateAdminProfile(
  token: string,
  id: string,
  payload: AdminPartnerProfilePayload
): Promise<AdminPartnerProfile> {
  const res = await fetch(`/api/admin/profiles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ profile: AdminPartnerProfile }>(res);
  return data.profile;
}

export async function setAdminProfileEnabled(
  token: string,
  id: string,
  enabled: boolean
): Promise<AdminPartnerProfile> {
  const action = enabled ? 'enable' : 'disable';
  const res = await fetch(`/api/admin/profiles/${encodeURIComponent(id)}/${action}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonOrThrow<{ profile: AdminPartnerProfile }>(res);
  return data.profile;
}

export async function deleteAdminProfile(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/profiles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function translateAdminProfileBnToEn(
  token: string,
  bnFields: AdminProfileTranslationInput
): Promise<AdminProfileTranslationResult> {
  const res = await fetch('/api/admin/profiles/translate', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(bnFields),
  });
  const data = await parseJsonOrThrow<{ translated: AdminProfileTranslationResult }>(res);
  return data.translated ?? {};
}

/**
 * Resizes/normalizes an admin-selected image file in the browser before upload
 * so portraits remain crisp and compact (< 5 MB limit).
 */
export function prepareAdminPhotoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`"${file.name}" is not a supported image file.`));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error(`"${file.name}" exceeds 15 MB.`));
      return;
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 960;
        const w = img.naturalWidth || maxDim;
        const h = img.naturalHeight || maxDim;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const outW = Math.max(1, Math.round(w * scale));
        const outH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          reject(new Error('Could not process selected photo.'));
          return;
        }
        ctx.drawImage(img, 0, 0, outW, outH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        URL.revokeObjectURL(objUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objUrl);
        reject(new Error(`Failed to prepare "${file.name}".`));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error(`Unable to read "${file.name}".`));
    };
    img.src = objUrl;
  });
}
