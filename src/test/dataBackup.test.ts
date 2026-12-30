import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, treeRepository } from '../core/db';
import { exportLocalBackup, importLocalBackup, readBackupFile } from '../core/backup/dataBackup';
import { uuidv7 } from '../shared/utils/uuid';

const base = {
  createdAt: 1,
  updatedAt: 1,
  serverVersion: 0,
  localRevision: 0,
  syncStatus: 'pending' as const,
  deletedAt: null,
};

beforeEach(async () => {
  await db.delete();
  await db.open();
});

afterEach(async () => {
  await db.delete();
  await db.open();
});

describe('respaldo local completo', () => {
  it('exporta e importa entidades, cola y fotografías binarias', async () => {
    const treeId = uuidv7();
    const ownerId = uuidv7();
    const photoId = uuidv7();
    await treeRepository.create({ ...base, id: treeId, name: 'Familia de prueba', ownerId });
    const photoBlob = {
      ...base,
      id: uuidv7(),
      photoId,
      kind: 'thumbnail',
      blob: new window.Blob(['contenido-foto'], { type: 'image/png' }),
      size: 13,
    } as const;
    const blobRows = vi.spyOn(db.photoBlobs, 'toArray').mockResolvedValue([photoBlob]);

    const backup = await exportLocalBackup();
    expect(backup.data.trees).toHaveLength(1);
    expect(backup.data.syncOutbox).toHaveLength(1);
    expect(backup.data.photoBlobs[0].blob).toBeTruthy();
    expect(atob(backup.data.photoBlobs[0].blob)).toBe('contenido-foto');
    blobRows.mockRestore();

    await db.transaction('rw', [db.trees, db.photoBlobs, db.syncOutbox], async () => {
      await db.trees.clear();
      await db.photoBlobs.clear();
      await db.syncOutbox.clear();
    });
    await importLocalBackup(backup);

    expect((await db.trees.toArray())[0]).toMatchObject({ id: treeId, name: 'Familia de prueba' });
    expect(await db.syncOutbox.count()).toBe(1);
    expect(await db.photoBlobs.count()).toBe(1);
  });

  it('rechaza un archivo con formato incompatible sin modificar datos', async () => {
    const original = {
      ...base,
      id: uuidv7(),
      name: 'No borrar',
      ownerId: uuidv7(),
    };
    await db.trees.put(original);
    const file = new File([JSON.stringify({ format: 'otro', version: 1 })], 'invalido.json', {
      type: 'application/json',
    });

    await expect(readBackupFile(file)).rejects.toThrow('no compatibles');
    expect((await db.trees.toArray())[0]).toMatchObject({ id: original.id });
  });
});
