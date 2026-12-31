import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../core/db';
import { listConflicts, resolveConflictKeepLocal, resolveConflictKeepServer } from '../core/sync';
import { uuidv7 } from '../shared/utils/uuid';

async function clearAll() {
  await db.transaction('rw', [db.trees, db.persons, db.relationships, db.photos, db.photoBlobs, db.syncOperations, db.conflictSnapshots], async () => {
    await db.trees.clear();
    await db.persons.clear();
    await db.relationships.clear();
    await db.photos.clear();
    await db.photoBlobs.clear();
    await db.syncOperations.clear();
    await db.conflictSnapshots.clear();
  });
}

describe('Fase 11 - resolucion manual de conflictos', () => {
  beforeEach(async () => {
    if (!db.isOpen()) await db.open();
    await clearAll();
  });

  it('listConflicts devuelve operaciones bloqueadas con snapshot', async () => {
    const opId = uuidv7();
    const personId = uuidv7();
    const treeId = uuidv7();
    await db.syncOperations.add({
      operationId: opId,
      entityType: 'person',
      entityId: personId,
      operationType: 'update',
      baseServerVersion: 1,
      payload: { firstName: 'Local' },
      createdAt: Date.now(),
      status: 'blocked',
      retryCount: 0,
      lastError: 'conflict',
      dependsOn: [],
    } as any);
    await db.conflictSnapshots.put({ operationId: opId, server: { first_name: 'Server', server_version: 2 }, createdAt: Date.now() });
    await db.persons.add({ id: personId, treeId, firstName: 'Local', lifeStatus: 'alive', createdAt: Date.now(), updatedAt: Date.now(), serverVersion: 1, localRevision: 1, syncStatus: 'conflict', deletedAt: null } as any);

    const conflicts = await listConflicts();
    expect(conflicts.length).toBe(1);
    expect(conflicts[0].operation.operationId).toBe(opId);
    expect(conflicts[0].server?.firstName).toBe('Server');
  });

  it('resolveConflictKeepLocal crea nueva operacion y no reenvía la original', async () => {
    const opId = uuidv7();
    const personId = uuidv7();
    const treeId = uuidv7();
    await db.syncOperations.add({
      operationId: opId,
      entityType: 'person',
      entityId: personId,
      operationType: 'update',
      baseServerVersion: 1,
      payload: { firstName: 'Local' },
      createdAt: Date.now(),
      status: 'blocked',
      retryCount: 0,
      lastError: 'conflict',
      dependsOn: [],
    } as any);
    await db.conflictSnapshots.put({ operationId: opId, server: { first_name: 'Server', server_version: 3 }, createdAt: Date.now() });
    await db.persons.add({ id: personId, treeId, firstName: 'Local', lifeStatus: 'alive', createdAt: Date.now(), updatedAt: Date.now(), serverVersion: 1, localRevision: 2, syncStatus: 'conflict', deletedAt: null } as any);

    const res = await resolveConflictKeepLocal(opId);
    expect(res.ok).toBe(true);
    expect(res.newOperationId).toBeTruthy();
    expect(res.newOperationId).not.toBe(opId);

    const original = await db.syncOperations.get(opId);
    expect(original?.status).toBe('confirmed');

    const newOp = await db.syncOperations.get(res.newOperationId!);
    expect(newOp?.status).toBe('pending');
    expect(newOp?.baseServerVersion).toBe(3);
    expect(newOp?.operationId).not.toBe(opId);

    const snap = await db.conflictSnapshots.get(opId);
    expect(snap).toBeUndefined();

    const pending = await db.syncOperations.where('status').equals('pending').toArray();
    expect(pending.some((o) => o.operationId === opId)).toBe(false);
  });

  it('resolveConflictKeepServer aplica version del servidor y limpia conflicto', async () => {
    const opId = uuidv7();
    const personId = uuidv7();
    const treeId = uuidv7();
    await db.syncOperations.add({
      operationId: opId,
      entityType: 'person',
      entityId: personId,
      operationType: 'update',
      baseServerVersion: 1,
      payload: { firstName: 'Local' },
      createdAt: Date.now(),
      status: 'blocked',
      retryCount: 0,
      lastError: 'conflict',
      dependsOn: [],
    } as any);
    await db.conflictSnapshots.put({ operationId: opId, server: { first_name: 'Server', server_version: 4, tree_id: treeId, life_status: 'alive', created_at: Date.now(), updated_at: Date.now(), deleted_at: null }, createdAt: Date.now() });
    await db.persons.add({ id: personId, treeId, firstName: 'Local', lifeStatus: 'alive', createdAt: Date.now(), updatedAt: Date.now(), serverVersion: 1, localRevision: 2, syncStatus: 'conflict', deletedAt: null } as any);

    const res = await resolveConflictKeepServer(opId);
    expect(res.ok).toBe(true);

    const person = await db.persons.get(personId);
    expect(person?.firstName).toBe('Server');
    expect(person?.syncStatus).toBe('synced');
    expect(person?.serverVersion).toBe(4);
  });

  it('no aplica una relación del servidor que crearía un ciclo', async () => {
    const treeId = uuidv7();
    const [a, b, c] = [uuidv7(), uuidv7(), uuidv7()];
    const relationshipId = uuidv7();
    const operationId = uuidv7();
    const base = {
      treeId,
      createdAt: 1,
      updatedAt: 1,
      serverVersion: 1,
      localRevision: 1,
      syncStatus: 'synced' as const,
      deletedAt: null,
    };
    await db.relationships.bulkPut([
      { ...base, id: uuidv7(), person1Id: a, person2Id: b, type: 'parent' },
      { ...base, id: uuidv7(), person1Id: b, person2Id: c, type: 'parent' },
      { ...base, id: relationshipId, person1Id: c, person2Id: uuidv7(), type: 'parent' },
    ]);
    await db.syncOperations.add({
      operationId,
      entityType: 'relationship',
      entityId: relationshipId,
      operationType: 'update',
      baseServerVersion: 1,
      payload: null,
      createdAt: Date.now(),
      status: 'blocked',
      retryCount: 0,
      lastError: 'conflict',
      dependsOn: [],
    });
    await db.conflictSnapshots.put({
      operationId,
      server: {
        ...base,
        id: relationshipId,
        person1Id: c,
        person2Id: a,
        type: 'parent',
        serverVersion: 2,
      },
      createdAt: Date.now(),
    });

    const result = await resolveConflictKeepServer(operationId);

    expect(result.ok).toBe(false);
    expect(result.reason).toContain('relationship creates a cycle');
    expect((await db.relationships.get(relationshipId))?.person2Id).not.toBe(a);
    expect((await db.syncOperations.get(operationId))?.status).toBe('blocked');
  });
});
