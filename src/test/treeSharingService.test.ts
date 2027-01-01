import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, uuidv7 } from '../core/db';
import { createTreeShareLink } from '../features/family-tree/services/treeSharing';

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), rpc: vi.fn() }));
vi.mock('../core/supabase', () => ({ supabase: { auth: { getSession: mocks.getSession }, rpc: mocks.rpc } }));

beforeEach(async () => {
  await db.delete();
  await db.open();
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({ data: { session: {} }, error: null });
  mocks.rpc.mockResolvedValue({ data: 'secret-token', error: null });
});
afterEach(async () => { await db.delete(); await db.open(); });

describe('createTreeShareLink', () => {
  it('refuses to invite when the tree has unconfirmed edits', async () => {
    const treeId = uuidv7();
    await db.trees.put({
      id: treeId, name: 'Familia', ownerId: uuidv7(), createdAt: 1, updatedAt: 1,
      localRevision: 1, serverVersion: 1, syncStatus: 'pending', deletedAt: null,
    });
    await expect(createTreeShareLink(treeId)).rejects.toThrow('Sincroniza primero');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('places the invitation secret in the fragment for a synchronized tree', async () => {
    const treeId = uuidv7();
    await db.trees.put({
      id: treeId, name: 'Familia', ownerId: uuidv7(), createdAt: 1, updatedAt: 1,
      localRevision: 1, serverVersion: 1, syncStatus: 'synced', deletedAt: null,
    });
    const link = await createTreeShareLink(treeId);
    expect(new URL(link).hash).toBe('#token=secret-token');
    expect(mocks.rpc).toHaveBeenCalledWith('create_tree_share_link', { p_tree_id: treeId });
  });
});
