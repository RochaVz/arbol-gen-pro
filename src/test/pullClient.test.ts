import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../core/db';
import { getPullCursor, pullChanges } from '../core/sync/pullClient';
import { uuidv7 } from '../shared/utils/uuid';

const mocks = vi.hoisted(() => ({ getAccessToken: vi.fn() }));

vi.mock('../core/supabase/client', () => ({ getAccessToken: mocks.getAccessToken }));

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
  mocks.getAccessToken.mockResolvedValue('test-token');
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
