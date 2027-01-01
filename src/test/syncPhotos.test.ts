import { describe, expect, it, vi } from 'vitest';
import { db } from '../core/db';

const mocks = vi.hoisted(() => ({ upload: vi.fn() }));
vi.mock('../features/photo/services/photoStorage', () => ({ uploadSharedPhotos: mocks.upload }));
vi.mock('../core/sync/pullClient', () => ({ pullChanges: vi.fn().mockResolvedValue({ ok: true }) }));
vi.mock('../core/supabase/client', () => ({ getAccessToken: vi.fn().mockResolvedValue('token') }));
import { SyncEngine } from '../core/sync/syncEngine';

describe('errores de sincronización de fotos', () => {
  it('mantiene visible el error automático y lo limpia cuando el reintento funciona', async () => {
    await db.syncOutbox.clear();
    mocks.upload.mockResolvedValueOnce({ ok: false, message: 'No se pudo subir la foto.' }).mockResolvedValueOnce({ ok: true });
    const engine = new SyncEngine();
    expect((await engine.syncNow()).status).toBe('error');
    expect(engine.getPhotoError()).toBe('No se pudo subir la foto.');
    expect((await engine.syncNow()).ok).toBe(true);
    expect(engine.getPhotoError()).toBeNull();
  });
});
