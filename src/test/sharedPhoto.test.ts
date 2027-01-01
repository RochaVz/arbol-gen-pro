import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '../core/db';
import type { Photo, PhotoBlob } from '../core/db/schema';
import { uuidv7 } from '../shared/utils/uuid';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), token: vi.fn() }));
vi.mock('../core/supabase', () => ({
  supabase: { rpc: mocks.rpc },
  getAccessToken: mocks.token,
}));

import { stripJpegMetadata, uploadSharedPhotos } from '../features/photo/services/photoStorage';

function photo(id: string, treeId: string, changes: Partial<Photo> = {}): Photo {
  return { id, treeId, createdAt: 1, updatedAt: 1, serverVersion: 1, localRevision: 1, syncStatus: 'synced', deletedAt: null, ...changes };
}

async function addOriginal(photoId: string) {
  await db.photoBlobs.add({
    id: uuidv7(), photoId, kind: 'original', blob: new Blob(['image'], { type: 'image/jpeg' }),
    size: 5, createdAt: 1, updatedAt: 1, serverVersion: 0, localRevision: 1, syncStatus: 'pending', deletedAt: null,
  } as PhotoBlob);
}

describe('fotografías compartidas', () => {
  beforeEach(async () => {
    await db.photos.clear();
    await db.photoBlobs.clear();
    await db.syncOutbox.clear();
    await db.changeLog.clear();
    mocks.rpc.mockReset();
    mocks.token.mockReset().mockResolvedValue('token');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-key');
    vi.stubEnv('VITE_SHARED_PHOTOS_ENABLED', 'true');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('solo sube originales locales y sincronizados de árboles compartidos', async () => {
    const shared = uuidv7(), privatePhoto = uuidv7(), remote = uuidv7(), pending = uuidv7();
    const sharedTree = uuidv7(), privateTree = uuidv7();
    const key = `trees/${sharedTree}/photos/${shared}`;
    await db.photos.bulkAdd([
      photo(shared, sharedTree),
      photo(privatePhoto, privateTree),
      photo(remote, sharedTree),
      photo(pending, sharedTree, { syncStatus: 'pending' }),
    ]);
    await Promise.all([shared, privatePhoto, pending].map(addOriginal));
    mocks.rpc.mockResolvedValue({ data: [{ tree_id: sharedTree }], error: null });
    vi.stubGlobal('Image', class {
      naturalWidth = 100;
      naturalHeight = 100;
      onload: (() => void) | null = null;
      set src(_value: string) { queueMicrotask(() => this.onload?.()); }
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ r2Key: key }),
    }));
    vi.stubGlobal('FormData', class { append = vi.fn(); });
    const BrowserURL = URL;
    vi.stubGlobal('URL', class extends BrowserURL {
      static createObjectURL = vi.fn(() => 'blob:preview');
      static revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback({
      type: 'image/jpeg',
      arrayBuffer: async () => Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9]).buffer,
    } as Blob));

    expect(await uploadSharedPhotos()).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect((await db.photos.get(shared))?.r2Key).toBe(key);
    expect((await db.photos.get(privatePhoto))?.r2Key).toBeUndefined();
    expect((await db.syncOutbox.where('[entityType+entityId]').equals(['photo', shared]).toArray())).toHaveLength(1);
    expect(await db.photoBlobs.count()).toBe(3);
  });

  it('informa el error al consultar permisos y conserva las copias', async () => {
    const id = uuidv7();
    await db.photos.add(photo(id, uuidv7()));
    await addOriginal(id);
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'unavailable' } });
    expect(await uploadSharedPhotos()).toEqual({ ok: false, message: 'No se pudo comprobar qué árboles comparten fotografías.' });
    expect(await db.photoBlobs.count()).toBe(1);
  });

  it('no intenta subir fotos cuando la función está desactivada', async () => {
    vi.stubEnv('VITE_SHARED_PHOTOS_ENABLED', 'false');
    const id = uuidv7();
    await db.photos.add(photo(id, uuidv7()));
    await addOriginal(id);
    expect(await uploadSharedPhotos()).toEqual({ ok: true });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(await db.photoBlobs.count()).toBe(1);
  });

  it('elimina perfiles ICC y otros metadatos de miniaturas JPEG generadas por el navegador', async () => {
    const bytes = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2,
      0xff, 0xe2, 0, 4, 3, 4,
      0xff, 0xfe, 0, 4, 5, 6,
      0xff, 0xda, 0, 2, 7, 0xff, 0xd9,
    ]);
    const result = await stripJpegMetadata({ arrayBuffer: async () => bytes.buffer } as Blob);
    const output = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(result);
    });
    expect([...new Uint8Array(output)]).toEqual([
      0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 7, 0xff, 0xd9,
    ]);
  });
});
