import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, treeRepository } from '../core/db';
import {
  analyzeBackupImport,
  exportLocalBackup,
  importLocalBackup,
  mergeLocalBackup,
  readBackupFile,
} from '../core/backup/dataBackup';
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
  it('combina sin borrar registros locales ni reemplazar conflictos', async () => {
    const localTreeId = uuidv7();
    const backupTreeId = uuidv7();
    const ownerId = uuidv7();

    await db.trees.put({
      ...base,
      id: localTreeId,
      name: 'Árbol local',
      ownerId,
    });

    const backup = await exportLocalBackup();
    backup.data.trees = [
      {
        ...base,
        id: localTreeId,
        name: 'Árbol distinto',
        ownerId,
      },
      {
        ...base,
        id: backupTreeId,
        name: 'Árbol del respaldo',
        ownerId,
      },
    ];

    const summary = await analyzeBackupImport(backup);
    expect(summary.missingEntities).toBe(1);
    expect(summary.conflictingEntities).toBe(1);

    await mergeLocalBackup(backup);

    expect(await db.trees.get(localTreeId)).toMatchObject({ name: 'Árbol local' });
    expect(await db.trees.get(backupTreeId)).toMatchObject({ name: 'Árbol del respaldo' });
  });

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

  it('rechaza un reemplazo con ciclos y conserva los datos locales', async () => {
    const treeId = uuidv7();
    const personIds = [uuidv7(), uuidv7(), uuidv7()];
    const localTree = { ...base, id: uuidv7(), name: 'Datos protegidos', ownerId: uuidv7() };
    await db.trees.put(localTree);

    const backup = await exportLocalBackup();
    backup.data.persons = personIds.map((id) => ({
      ...base,
      id,
      treeId,
      firstName: id,
      lifeStatus: 'unknown' as const,
    }));
    backup.data.relationships = [
      [personIds[0], personIds[1]],
      [personIds[1], personIds[2]],
      [personIds[2], personIds[0]],
    ].map(([person1Id, person2Id]) => ({
      ...base,
      id: uuidv7(),
      treeId,
      person1Id,
      person2Id,
      type: 'parent',
    }));

    const summary = await analyzeBackupImport(backup);
    expect(summary.replacementRelationshipIssues).toHaveLength(1);
    await expect(importLocalBackup(backup)).rejects.toThrow('relaciones inconsistentes');
    expect(await db.trees.get(localTree.id)).toMatchObject({ name: 'Datos protegidos' });
  });

  it('rechaza una combinación duplicada antes de escribir otras entidades', async () => {
    const treeId = uuidv7();
    const parentId = uuidv7();
    const childId = uuidv7();
    const parent = { ...base, id: parentId, treeId, firstName: 'Patricia', lifeStatus: 'unknown' as const };
    const child = { ...base, id: childId, treeId, firstName: 'Carlos', lifeStatus: 'unknown' as const };
    const existingRelationship = {
      ...base,
      id: uuidv7(),
      treeId,
      person1Id: parentId,
      person2Id: childId,
      type: 'parent',
    };
    await db.persons.bulkPut([parent, child]);
    await db.relationships.put(existingRelationship);

    const backup = await exportLocalBackup();
    const addedTree = { ...base, id: uuidv7(), name: 'No debe agregarse', ownerId: uuidv7() };
    backup.data.trees.push(addedTree);
    backup.data.relationships.push({
      ...existingRelationship,
      id: uuidv7(),
    });

    const summary = await analyzeBackupImport(backup);
    expect(summary.mergeRelationshipIssues).toHaveLength(1);
    await expect(mergeLocalBackup(backup)).rejects.toThrow('relaciones inconsistentes');
    expect(await db.trees.get(addedTree.id)).toBeUndefined();
    expect(await db.relationships.count()).toBe(1);
  });
});
