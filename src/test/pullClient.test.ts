import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../core/db';
import { getPullCursor, pullChanges, pullTreeSnapshot, REMOTE_CHANGES_EVENT } from '../core/sync/pullClient';
import { uuidv7 } from '../shared/utils/uuid';

const mocks = vi.hoisted(() => ({ getAccessToken: vi.fn(), from: vi.fn() }));

vi.mock('../core/supabase/client', () => ({ getAccessToken: mocks.getAccessToken, supabase: { from: mocks.from } }));

function remoteRelationship(id: string, treeId: string, parentId: string, childId: string) {
  return {
    id,
    tree_id: treeId,
    person1_id: parentId,
    person2_id: childId,
    type: 'parent',
    created_at: 1,
    updated_at: 1,
    server_version: 1,
    local_revision: 1,
    deleted_at: null,
  };
}

function localRelationship(id: string, treeId: string, parentId: string, childId: string) {
  return {
    id,
    treeId,
    person1Id: parentId,
    person2Id: childId,
    type: 'parent',
    createdAt: 1,
    updatedAt: 1,
    serverVersion: 1,
    localRevision: 1,
    syncStatus: 'synced' as const,
    deletedAt: null,
  };
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-key');
  mocks.getAccessToken.mockReset();
  mocks.from.mockReset();
  mocks.getAccessToken.mockResolvedValue('test-token');
});

describe('pullTreeSnapshot', () => {
  it('loads prior tree data, preserving newer local changes and notifying the app', async () => {
    const treeId = uuidv7();
    const personId = uuidv7();
    await db.persons.put({
      id: personId, treeId, firstName: 'Cambios locales', lifeStatus: 'alive',
      createdAt: 1, updatedAt: 2, serverVersion: 4, localRevision: 1,
      syncStatus: 'synced', deletedAt: null,
    });
    const rows: Record<string, Array<Record<string, unknown>>> = {
      trees: [{ id: treeId, name: 'Familia', owner_id: uuidv7(), created_at: 1, updated_at: 1, server_version: 1, deleted_at: null }],
      persons: [{ id: personId, tree_id: treeId, first_name: 'Versión anterior', life_status: 'alive', created_at: 1, updated_at: 1, server_version: 2, deleted_at: null }],
    };
    mocks.from.mockImplementation((table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        gt: () => query,
        then: (resolve: (value: { data: Array<Record<string, unknown>>; error: null }) => unknown) =>
          Promise.resolve({ data: rows[table] ?? [], error: null }).then(resolve),
      };
      return query;
    });
    const notify = vi.fn();
    window.addEventListener(REMOTE_CHANGES_EVENT, notify);
    try {
      const result = await pullTreeSnapshot(treeId);
      expect(result.ok).toBe(true);
      expect((await db.trees.get(treeId))?.name).toBe('Familia');
      expect((await db.persons.get(personId))?.firstName).toBe('Cambios locales');
      expect(notify).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(REMOTE_CHANGES_EVENT, notify);
    }
  });

  it('paginates a large snapshot without overwriting an edit whose sync failed', async () => {
    const treeId = uuidv7();
    const ids = Array.from({ length: 201 }, () => uuidv7()).sort();
    const pendingId = ids[0];
    await db.persons.put({
      id: pendingId, treeId, firstName: 'Edición pendiente', lifeStatus: 'alive',
      createdAt: 1, updatedAt: 1, serverVersion: 1, localRevision: 1,
      syncStatus: 'error', deletedAt: null,
    });
    await db.syncOutbox.put({
      operationId: uuidv7(), entityType: 'person', entityId: pendingId,
      operationType: 'update', baseServerVersion: 1, payload: { treeId },
      createdAt: 1, status: 'failed', retryCount: 1, lastError: 'error', dependsOn: [],
    });
    const rows: Record<string, Array<Record<string, unknown>>> = {
      trees: [{ id: treeId, name: 'Familia', owner_id: uuidv7(), created_at: 1, updated_at: 1, server_version: 1, deleted_at: null }],
      persons: ids.map((id) => ({
        id, tree_id: treeId, first_name: 'Servidor', life_status: 'alive',
        created_at: 1, updated_at: 1, server_version: 2, deleted_at: null,
      })),
    };
    mocks.from.mockImplementation((table: string) => {
      let after = '';
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        gt: (_field: string, value: string) => { after = value; return query; },
        then: (resolve: (value: { data: Array<Record<string, unknown>>; error: null }) => unknown) =>
          Promise.resolve({ data: (rows[table] ?? []).filter((row) => String(row.id) > after).slice(0, 200), error: null }).then(resolve),
      };
      return query;
    });
    const result = await pullTreeSnapshot(treeId);
    expect(result.ok).toBe(true);
    expect(await db.persons.count()).toBe(201);
    expect((await db.persons.get(pendingId))?.firstName).toBe('Edición pendiente');
    expect(mocks.from.mock.calls.filter(([table]) => table === 'persons')).toHaveLength(2);
  });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await db.delete();
  await db.open();
});

describe('pullChanges relationship validation', () => {
  it('rejects a remote relationship that would create a cycle without advancing the cursor', async () => {
    const treeId = uuidv7();
    const [a, b, c] = [uuidv7(), uuidv7(), uuidv7()];
    const remoteId = uuidv7();
    await db.relationships.bulkPut([
      localRelationship(uuidv7(), treeId, a, b),
      localRelationship(uuidv7(), treeId, b, c),
    ]);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        entities: { relationship: [remoteRelationship(remoteId, treeId, c, a)] },
        changeLogs: [],
        cursor: 10,
        hasMore: false,
      }),
    }));

    const result = await pullChanges(treeId);

    expect(result.ok).toBe(false);
    expect(result.message).toContain('relationship creates a cycle');
    expect(result.cursor).toBe(0);
    expect(getPullCursor(treeId)).toBe(0);
    expect(await db.relationships.get(remoteId)).toBeUndefined();
  });

  it('applies a valid remote relationship and advances the cursor', async () => {
    const treeId = uuidv7();
    const remoteId = uuidv7();
    const parentId = uuidv7();
    const childId = uuidv7();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        entities: { relationship: [remoteRelationship(remoteId, treeId, parentId, childId)] },
        changeLogs: [],
        cursor: 12,
        hasMore: false,
      }),
    }));

    const result = await pullChanges(treeId);

    expect(result.ok).toBe(true);
    expect(result.applied).toBe(1);
    expect(getPullCursor(treeId)).toBe(12);
    expect(await db.relationships.get(remoteId)).toMatchObject({ treeId, person1Id: parentId, person2Id: childId });
  });
});
