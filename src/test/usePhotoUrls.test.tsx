import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Photo } from '../core/db/schema';

const mocks = vi.hoisted(() => ({ blobs: vi.fn(), signed: vi.fn() }));
vi.mock('../features/photo/services/photoStorage', () => ({
  getPhotoBlobs: mocks.blobs,
  getSignedPhotoUrl: mocks.signed,
}));
import { usePhotoUrls } from '../features/photo/hooks/usePhotoUrls';

const remote: Photo = {
  id: 'photo', treeId: 'tree', r2Key: 'key', createdAt: 1, updatedAt: 1,
  serverVersion: 1, localRevision: 1, syncStatus: 'synced', deletedAt: null,
};
const photos = [remote];

beforeEach(() => vi.stubEnv('VITE_SHARED_PHOTOS_ENABLED', 'true'));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('resolución de fotografías', () => {
  it('prefiere la miniatura local y libera su URL', async () => {
    const revoke = vi.fn();
    const BrowserURL = URL;
    vi.stubGlobal('URL', class extends BrowserURL {
      static createObjectURL = vi.fn(() => 'blob:local');
      static revokeObjectURL = revoke;
    });
    mocks.blobs.mockResolvedValue([{ kind: 'thumbnail', blob: new Blob(['x']), deletedAt: null }]);
    const { result, unmount } = renderHook(() => usePhotoUrls(photos));
    await waitFor(() => expect(result.current.urls.photo).toBe('blob:local'));
    expect(mocks.signed).not.toHaveBeenCalled();
    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:local');
  });

  it('solicita originales remotos solo cuando se eligen', async () => {
    mocks.blobs.mockResolvedValue([{ kind: 'thumbnail', blob: new Blob(['x']), deletedAt: null }]);
    mocks.signed.mockResolvedValue({ url: 'https://example.test/original', expiresAt: Date.now() + 900000 });
    const { result } = renderHook(() => usePhotoUrls(photos, 'original'));
    await waitFor(() => expect(result.current.urls.photo).toBe('https://example.test/original'));
    expect(mocks.signed).toHaveBeenCalledWith('key', 'original');
  });

  it('expone errores de acceso a fotos remotas', async () => {
    mocks.blobs.mockResolvedValue([]);
    mocks.signed.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => usePhotoUrls(photos));
    await waitFor(() => expect(result.current.failedIds).toEqual(['photo']));
  });
});
