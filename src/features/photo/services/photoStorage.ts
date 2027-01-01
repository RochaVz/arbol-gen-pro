export { MAX_PHOTO_SIZE_BYTES } from './photoCompression';
import { db, photoRepository, unconfirmedCreateOperations } from '../../../core/db';
import type { Photo, PhotoBlob } from '../../../core/db/schema';
import { uuidv7 } from '../../../shared/utils/uuid';
import { getAccessToken, supabase } from '../../../core/supabase';
import { compressPhoto, MAX_PHOTO_SIZE_BYTES } from './photoCompression';
import type { PhotoVersions } from './photoCompression';
import { sharedPhotosEnabled } from '../config';

export const PHOTO_SIGNED_URL_TTL_MS = 15 * 60 * 1000;

export interface SavePhotoParams {
  file: File | Blob;
  treeId: string;
  personId?: string;
  eventId?: string;
  description?: string;
}

export interface SavePhotoResult {
  photo: Photo;
  blobs: PhotoBlob[];
  operation: any;
  versions: PhotoVersions;
}

export async function savePhotoLocally(params: SavePhotoParams): Promise<SavePhotoResult> {
  const { file, treeId } = params;
  if (!file) throw new Error('missing_file');
  if (file.size > MAX_PHOTO_SIZE_BYTES) throw new Error('file_too_large');
  if (!treeId) throw new Error('missing_tree');

  const versions = await compressPhoto(file);

  const storageOk = await ensureStorageAvailable(file.size * 3 + 1024);
  if (!storageOk) throw new Error('insufficient_storage');

  const id = uuidv7();
  const photo: Photo = {
    id,
    treeId,
    personId: params.personId,
    eventId: params.eventId,
    description: params.description,
    mimeType: versions.mimeType,
    sizeBytes: versions.sizeBytes,
    size: versions.sizeBytes,
    width: versions.width,
    height: versions.height,
    kind: 'original',
    r2Key: undefined,
    uploadedAt: undefined,
    syncStatus: 'pending',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    serverVersion: 0,
    localRevision: 0,
    deletedAt: null,
  } as Photo;

  const now = Date.now();
  const blobs: PhotoBlob[] = [
    { id: uuidv7(), photoId: id, kind: 'original', blob: versions.original, size: versions.original.size, createdAt: now, updatedAt: now, serverVersion: 0, localRevision: 1, syncStatus: 'pending', deletedAt: null } as PhotoBlob,
    { id: uuidv7(), photoId: id, kind: 'optimized', blob: versions.optimized, size: versions.optimized.size, createdAt: now, updatedAt: now, serverVersion: 0, localRevision: 1, syncStatus: 'pending', deletedAt: null } as PhotoBlob,
    { id: uuidv7(), photoId: id, kind: 'thumbnail', blob: versions.thumbnail, size: versions.thumbnail.size, createdAt: now, updatedAt: now, serverVersion: 0, localRevision: 1, syncStatus: 'pending', deletedAt: null } as PhotoBlob,
  ];

  const { entity, operation } = await db.transaction('rw', [db.photos, db.photoBlobs, db.syncOperations, db.changeLog], async () => {
    const dependencies: Array<{ entityType: 'tree' | 'person' | 'event'; entityId: string }> = [
      { entityType: 'tree', entityId: treeId },
    ];
    if (params.personId) dependencies.push({ entityType: 'person', entityId: params.personId });
    if (params.eventId) dependencies.push({ entityType: 'event', entityId: params.eventId });
    const dependsOn = await unconfirmedCreateOperations(dependencies);
    const saved = await photoRepository.create(photo);
    await db.syncOperations.update(saved.operation.operationId, { dependsOn });
    await db.photoBlobs.bulkPut(blobs);
    return { ...saved, operation: { ...saved.operation, dependsOn } };
  });

  return { photo: entity, blobs, operation, versions };
}

export async function getPhotoBlobs(photoId: string): Promise<PhotoBlob[]> {
  return db.photoBlobs.where('photoId').equals(photoId).toArray();
}

export function isPhotoUploaded(photo: Photo | null | undefined): boolean {
  return !!photo?.r2Key && !!photo?.uploadedAt;
}

export function isPhotoRegistered(photo: Photo | null | undefined): boolean {
  return !!photo && photo.syncStatus === 'synced' && !!photo.r2Key;
}

export function photoState(photo: Photo | null | undefined): 'saved' | 'uploaded' | 'registered' {
  if (isPhotoRegistered(photo)) return 'registered';
  if (isPhotoUploaded(photo)) return 'uploaded';
  return 'saved';
}

export async function stripJpegMetadata(blob: Blob): Promise<Blob> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('thumbnail_invalid_jpeg');
  const parts: BlobPart[] = [bytes.slice(0, 2)];
  let offset = 2;
  while (offset + 3 < bytes.length) {
    const start = offset;
    if (bytes[offset++] !== 0xff) throw new Error('thumbnail_invalid_jpeg');
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda) {
      parts.push(bytes.slice(start));
      return new Blob(parts, { type: 'image/jpeg' });
    }
    if (offset + 1 >= bytes.length) throw new Error('thumbnail_invalid_jpeg');
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) throw new Error('thumbnail_invalid_jpeg');
    offset += length;
    if (!((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe)) parts.push(bytes.slice(start, offset));
  }
  throw new Error('thumbnail_invalid_jpeg');
}

export async function makeShareThumbnail(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('thumbnail_decode_failed'));
      image.src = url;
    });
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height) throw new Error('thumbnail_dimensions_invalid');
    const scale = Math.min(1, 200 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('thumbnail_canvas_unavailable');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!result || result.type !== 'image/jpeg') throw new Error('thumbnail_encode_failed');
    return await stripJpegMetadata(result);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadPhoto(photoId: string): Promise<{ ok: boolean; r2Key?: string; reason?: string }> {
  const photo = await photoRepository.getById(photoId);
  if (!photo) return { ok: false, reason: 'not_found' };

  const blobs = await getPhotoBlobs(photoId);
  const original = blobs.find((b) => b.kind === 'original' && !b.deletedAt);
  if (!original?.blob) return { ok: false, reason: 'missing_blob' };
  const preview = blobs.find((b) => b.kind === 'thumbnail' && !b.deletedAt) ?? original;

  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) return { ok: false, reason: 'not_configured' };

  const token = await getAccessToken();
  if (!token) return { ok: false, reason: 'no_session' };

  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

  let thumbnail: Blob;
  try {
    thumbnail = await makeShareThumbnail(preview.blob);
  } catch (error) {
    return { ok: false, reason: `thumbnail:${error instanceof Error ? error.message : String(error)}` };
  }

  const form = new FormData();
  form.append('photoId', photoId);
  form.append('original', original.blob, 'original');
  form.append('thumbnail', thumbnail, 'thumbnail.jpg');
  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, '')}/functions/v1/photo-upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: anonKey,
      },
      body: form,
    });
  } catch (e) {
    return { ok: false, reason: `network:${String((e as Error)?.message ?? e)}` };
  }

  if (!res.ok) return { ok: false, reason: `http_${res.status}` };

  let body: unknown;
  try { body = await res.json(); } catch { return { ok: false, reason: 'invalid_upload_response' }; }
  const r2Key = typeof body === 'object' && body !== null && 'r2Key' in body ? body.r2Key : null;
  if (typeof r2Key !== 'string' || !r2Key) return { ok: false, reason: 'invalid_upload_response' };

  const updated = await photoRepository.update(photoId, { r2Key, uploadedAt: Date.now() });
  if (!updated) return { ok: false, reason: 'photo_removed_before_registration' };
  return { ok: true, r2Key };
}

export async function getSignedPhotoUrl(r2Key: string, variant: 'thumbnail' | 'original' = 'thumbnail'): Promise<{ url: string; expiresAt: number }> {
  if (!r2Key) throw new Error('missing_photo_key');
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) throw new Error('not_configured');
  const token = await getAccessToken();
  if (!token) throw new Error('no_session');
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  const res = await fetch(`${base.replace(/\/$/, '')}/functions/v1/photo-signed-url`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      apikey: anonKey,
    },
    body: JSON.stringify({ r2Key, variant }),
  });
  if (!res.ok) throw new Error(`photo_url_http_${res.status}`);
  const body: unknown = await res.json();
  if (typeof body !== 'object' || body === null || !('url' in body) || typeof body.url !== 'string' ||
    !('expiresAt' in body) || typeof body.expiresAt !== 'number') throw new Error('invalid_photo_url_response');
  return { url: body.url, expiresAt: body.expiresAt };
}

export async function uploadSharedPhotos(): Promise<{ ok: boolean; message?: string }> {
  if (!sharedPhotosEnabled()) return { ok: true };
  const candidates = (await db.photos.toArray()).filter((photo) =>
    !photo.deletedAt && !photo.localOnly && !photo.r2Key && photo.syncStatus === 'synced'
  );
  const local: Photo[] = [];
  for (const photo of candidates) {
    if ((await getPhotoBlobs(photo.id)).some((blob) => blob.kind === 'original' && !blob.deletedAt && blob.blob)) local.push(photo);
  }
  if (!local.length) return { ok: true };
  if (!supabase) return { ok: false, message: 'No se pudo comprobar qué árboles comparten fotografías.' };
  const { data, error } = await supabase.rpc('shared_photo_tree_ids');
  if (error || !Array.isArray(data)) {
    return { ok: false, message: 'No se pudo comprobar qué árboles comparten fotografías.' };
  }
  const sharedIds = new Set(data.map((row: { tree_id: string }) => row.tree_id));
  const failures: string[] = [];
  for (const photo of local.filter((item) => sharedIds.has(item.treeId))) {
    try {
      const result = await uploadPhoto(photo.id);
      if (!result.ok) failures.push(result.reason ?? 'error');
    } catch (error) {
      console.error('[photoStorage] Error al compartir fotografía', error);
      failures.push('error');
    }
  }
  if (failures.length) {
    return { ok: false, message: `No se pudieron compartir ${failures.length} fotografía(s) (${failures[0]}). Se reintentará sin borrar las copias locales.` };
  }
  return { ok: true };
}

export async function cleanupLocalBinaries(photoId: string): Promise<{ ok: boolean; reason?: string }> {
  const photo = await photoRepository.getById(photoId);
  if (!photo) return { ok: false, reason: 'not_found' };
  if (!isPhotoRegistered(photo)) {
    return { ok: false, reason: 'not_registered' };
  }
  await db.photoBlobs.where('photoId').equals(photoId).delete();
  return { ok: true };
}

export async function ensureStorageAvailable(requiredBytes: number): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      const available = (est.quota ?? 0) - (est.usage ?? 0);
      return available >= requiredBytes;
    }
  } catch {
    // ignore
  }
  return true;
}

export const savePhoto = savePhotoLocally;
export const addPhoto = savePhotoLocally;
export const uploadPhotoToR2 = uploadPhoto;
export const getSignedUrl = getSignedPhotoUrl;
export const signedUrl = getSignedPhotoUrl;
export const removeLocalBinaries = cleanupLocalBinaries;
export const deleteLocalBinariesIfRegistered = cleanupLocalBinaries;

export default {
  savePhotoLocally,
  savePhoto,
  addPhoto,
  getPhotoBlobs,
  isPhotoUploaded,
  isPhotoRegistered,
  photoState,
  uploadPhoto,
  uploadPhotoToR2,
  getSignedPhotoUrl,
  getSignedUrl,
  signedUrl,
  cleanupLocalBinaries,
  removeLocalBinaries,
  deleteLocalBinariesIfRegistered,
  ensureStorageAvailable,
  MAX_PHOTO_SIZE_BYTES: MAX_PHOTO_SIZE_BYTES,
  PHOTO_SIGNED_URL_TTL_MS,
};

