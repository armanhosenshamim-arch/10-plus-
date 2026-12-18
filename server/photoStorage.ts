import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PhotoGender, StorageDriver, resolveDataDir } from './photoDb.ts';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ParsedImagePayload {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  ext: 'jpg' | 'png' | 'webp';
}

export interface StoredPhotoAsset {
  storageDriver: StorageDriver;
  storageKey: string;
  imageUrl: string;
  mimeType: string;
  byteSize: number;
}

export interface PhotoStorageAdapter {
  readonly driver: StorageDriver;
  savePhoto(
    photoId: string,
    gender: PhotoGender,
    image: ParsedImagePayload
  ): Promise<StoredPhotoAsset>;
  readLocalPhoto(storageKey: string): Promise<Buffer | null>;
  deletePhoto(storageKey: string): Promise<void>;
}

/**
 * Validates base64 image data URL and verifies real magic-byte file headers
 * so only genuine JPEG, PNG, or WEBP images can ever be stored.
 */
export function parseAndValidateImageDataUrl(dataUrl: unknown): ParsedImagePayload {
  if (typeof dataUrl !== 'string') {
    throw new Error('Image payload must be a valid image data URL.');
  }

  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('Unsupported image format. Please upload a JPG, PNG, or WEBP photo.');
  }

  const base64Body = match[2];
  const estimatedBytes = Math.floor((base64Body.length * 3) / 4);
  if (estimatedBytes <= 0 || estimatedBytes > MAX_PHOTO_BYTES) {
    throw new Error('Photo must be smaller than 5 MB.');
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length < 12 || buffer.length > MAX_PHOTO_BYTES) {
    throw new Error('Photo file size is invalid or exceeds 5 MB.');
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { buffer, mimeType: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { buffer, mimeType: 'image/png', ext: 'png' };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { buffer, mimeType: 'image/webp', ext: 'webp' };
  }

  throw new Error('Invalid image file signature. Only genuine JPG, PNG, or WEBP files are allowed.');
}

class LocalDiskPhotoStorage implements PhotoStorageAdapter {
  readonly driver: StorageDriver = 'local';

  private getBaseUploadsDir(): string {
    return path.resolve(resolveDataDir(), 'uploads');
  }

  private resolveSafePath(storageKey: string): string {
    const baseDir = this.getBaseUploadsDir();
    const cleaned = storageKey.replace(/^\/+/, '');
    const resolved = path.resolve(baseDir, cleaned);
    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new Error('Invalid photo storage path.');
    }
    return resolved;
  }

  async savePhoto(
    photoId: string,
    gender: PhotoGender,
    image: ParsedImagePayload
  ): Promise<StoredPhotoAsset> {
    const safeGenderDir = gender === 'FEMALE' ? 'female' : 'male';
    const safeFileName = `${photoId.replace(/[^a-zA-Z0-9_-]/g, '')}.${image.ext}`;
    const storageKey = `${safeGenderDir}/${safeFileName}`;
    const targetPath = this.resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, image.buffer);

    return {
      storageDriver: 'local',
      storageKey,
      imageUrl: `/api/photos/file/${encodeURIComponent(photoId)}`,
      mimeType: image.mimeType,
      byteSize: image.buffer.length,
    };
  }

  async readLocalPhoto(storageKey: string): Promise<Buffer | null> {
    try {
      const filePath = this.resolveSafePath(storageKey);
      return await fs.readFile(filePath);
    } catch {
      return null;
    }
  }

  async deletePhoto(storageKey: string): Promise<void> {
    try {
      const filePath = this.resolveSafePath(storageKey);
      await fs.unlink(filePath);
    } catch {
      // Ignore missing file on disk
    }
  }
}

class CloudinaryPhotoStorage implements PhotoStorageAdapter {
  readonly driver: StorageDriver = 'cloudinary';

  constructor(
    private readonly cloudName: string,
    private readonly apiKey: string,
    private readonly apiSecret: string
  ) {}

  private signParams(params: Record<string, string>): string {
    const sorted = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return crypto.createHash('sha1').update(`${sorted}${this.apiSecret}`).digest('hex');
  }

  async savePhoto(
    photoId: string,
    gender: PhotoGender,
    image: ParsedImagePayload
  ): Promise<StoredPhotoAsset> {
    const folder = `life-partner-pool/${gender.toLowerCase()}`;
    const publicId = photoId.replace(/[^a-zA-Z0-9_-]/g, '');
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = this.signParams({
      folder,
      public_id: publicId,
      timestamp,
    });

    const dataUri = `data:${image.mimeType};base64,${image.buffer.toString('base64')}`;
    const form = new URLSearchParams();
    form.set('file', dataUri);
    form.set('api_key', this.apiKey);
    form.set('timestamp', timestamp);
    form.set('folder', folder);
    form.set('public_id', publicId);
    form.set('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.cloudName)}/image/upload`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Cloud photo upload failed (${res.status}): ${text.slice(0, 120)}`);
    }

    const uploaded = (await res.json()) as {
      public_id?: string;
      secure_url?: string;
    };

    if (!uploaded.secure_url || !uploaded.public_id) {
      throw new Error('Cloud photo upload returned an incomplete response.');
    }

    return {
      storageDriver: 'cloudinary',
      storageKey: uploaded.public_id,
      imageUrl: uploaded.secure_url,
      mimeType: image.mimeType,
      byteSize: image.buffer.length,
    };
  }

  async readLocalPhoto(): Promise<Buffer | null> {
    return null;
  }

  async deletePhoto(storageKey: string): Promise<void> {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = this.signParams({
      public_id: storageKey,
      timestamp,
    });

    const form = new URLSearchParams();
    form.set('public_id', storageKey);
    form.set('api_key', this.apiKey);
    form.set('timestamp', timestamp);
    form.set('signature', signature);

    await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.cloudName)}/image/destroy`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(10000),
      }
    ).catch(() => {
      // Best-effort cloud cleanup
    });
  }
}

export function getPhotoStorageAdapter(driverOverride?: StorageDriver): PhotoStorageAdapter {
  if (driverOverride === 'local') {
    return new LocalDiskPhotoStorage();
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    return new CloudinaryPhotoStorage(cloudName, apiKey, apiSecret);
  }

  return new LocalDiskPhotoStorage();
}
