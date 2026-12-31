/**
 * Browser-local IndexedDB Media Vault ($0 cloud storage cost).
 * Stores compressed character portraits, story covers, episode scene art,
 * and book chapter illustrations locally in the user's browser.
 * Referenced on Story/Character/Episode/Chapter records via `vault:<assetId>`.
 */

import { createId } from '../types/story';

export type MediaKind = 'cover' | 'portrait' | 'scene' | 'chapter' | 'map';

export interface MediaAsset {
  id: string;
  storyId: string;
  kind: MediaKind;
  targetId?: string;
  caption?: string;
  mimeType: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

const DB_NAME = 'arckeeper_media_vault_v1';
const STORE_NAME = 'assets';
const DB_VERSION = 1;

export const VAULT_PREFIX = 'vault:';

export function makeVaultRef(assetId: string): string {
  return `${VAULT_PREFIX}${assetId}`;
}

export function extractVaultId(ref?: string | null): string | null {
  if (!ref || !ref.startsWith(VAULT_PREFIX)) return null;
  return ref.slice(VAULT_PREFIX.length);
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('storyId', 'storyId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open media vault.'));
  });
}

/**
 * Resizes & compresses an uploaded image file via Canvas so portraits stay tiny
 * and book/cover plates stay crisp without bloating browser storage or EPUBs.
 */
export async function compressImageFile(
  file: File,
  maxDimension: number,
  quality = 0.86
): Promise<{ dataUrl: string; mimeType: string; width: number; height: number; sizeBytes: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    // Fill white background when converting transparent PNGs to JPEG for EPUB universal compatibility
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const base64Part = dataUrl.split(',')[1] ?? '';
    const sizeBytes = Math.round((base64Part.length * 3) / 4);

    return { dataUrl, mimeType, width, height, sizeBytes };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function saveMediaFile(
  file: File,
  meta: { storyId: string; kind: MediaKind; targetId?: string; caption?: string }
): Promise<MediaAsset> {
  const maxDim = meta.kind === 'portrait' ? 512 : meta.kind === 'map' ? 1600 : 1280;
  const compressed = await compressImageFile(file, maxDim, meta.kind === 'portrait' ? 0.85 : 0.88);
  const asset: MediaAsset = {
    id: createId('img'),
    storyId: meta.storyId,
    kind: meta.kind,
    targetId: meta.targetId,
    caption: meta.caption ?? file.name.replace(/\.[^.]+$/, ''),
    mimeType: compressed.mimeType,
    dataUrl: compressed.dataUrl,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    createdAt: new Date().toISOString(),
  };

  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(asset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save image to local vault.'));
  });
  db.close();
  return asset;
}

export async function saveMediaDataUrl(
  dataUrl: string,
  meta: {
    storyId: string;
    kind: MediaKind;
    targetId?: string;
    caption?: string;
    width?: number;
    height?: number;
  }
): Promise<MediaAsset> {
  const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
  const mimeType = mimeMatch?.[1] ?? 'image/jpeg';
  const base64Part = dataUrl.split(',')[1] ?? '';
  const sizeBytes = Math.round((base64Part.length * 3) / 4);

  const asset: MediaAsset = {
    id: createId('img'),
    storyId: meta.storyId,
    kind: meta.kind,
    targetId: meta.targetId,
    caption: meta.caption ?? 'Illustration',
    mimeType,
    dataUrl,
    width: meta.width ?? 1024,
    height: meta.height ?? 1024,
    sizeBytes,
    createdAt: new Date().toISOString(),
  };

  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(asset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save artwork to local vault.'));
  });
  db.close();
  return asset;
}

export async function getMediaAsset(assetId: string): Promise<MediaAsset | null> {
  try {
    const db = await openVaultDb();
    const result = await new Promise<MediaAsset | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(assetId);
      req.onsuccess = () => resolve((req.result as MediaAsset | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function listStoryMedia(storyId: string): Promise<MediaAsset[]> {
  try {
    const db = await openVaultDb();
    const results = await new Promise<MediaAsset[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const index = tx.objectStore(STORE_NAME).index('storyId');
      const req = index.getAll(IDBKeyRange.only(storyId));
      req.onsuccess = () => resolve((req.result as MediaAsset[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return results.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function deleteMediaAsset(assetId: string): Promise<void> {
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(assetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore cleanup failures
  }
}

export async function resolveMediaDataUrl(ref?: string | null): Promise<string | null> {
  if (!ref) return null;
  const vaultId = extractVaultId(ref);
  if (vaultId) {
    const asset = await getMediaAsset(vaultId);
    return asset?.dataUrl ?? null;
  }
  if (ref.startsWith('data:image/') || ref.startsWith('http://') || ref.startsWith('https://')) {
    return ref;
  }
  return null;
}

export function dataUrlToBinary(
  dataUrl: string
): { bytes: Uint8Array; mimeType: string; ext: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const base64 = match[2];
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const ext =
    mimeType === 'image/png'
      ? 'png'
      : mimeType === 'image/webp'
      ? 'webp'
      : 'jpg';
  return { bytes, mimeType, ext };
}
