import { create } from 'zustand';
import { treeRepository } from '../core/db';
import type { Tree } from '../core/db';

interface TreeStore {
  activeTreeId: string | null;
  trees: Tree[];
  isLoading: boolean;
  error: string | null;
  setActiveTreeId: (id: string | null) => void;
  load: () => Promise<void>;
  addTree: (tree: Partial<Omit<Tree, 'id' | 'createdAt' | 'updatedAt'>> & { id: string; name: string }) => Promise<void>;
  updateTree: (id: string, updates: Partial<Tree>) => Promise<void>;
  removeTree: (id: string) => Promise<void>;
}

export const useTreeStore = create<TreeStore>((set, get) => ({
  activeTreeId: null,
  trees: [],
  isLoading: false,
  error: null,
  setActiveTreeId: (id) => {
    if (id) localStorage.setItem('active-tree-id', id);
    else localStorage.removeItem('active-tree-id');
    set({ activeTreeId: id });
  },
  load: async () => {
    set({ isLoading: true, error: null });
    try {
      const trees = await treeRepository.list();
      const savedId = localStorage.getItem('active-tree-id');
      const activeTreeId =
        get().activeTreeId ||
        (savedId && trees.some((tree) => tree.id === savedId && !tree.deletedAt) ? savedId : null) ||
        trees.find((tree) => !tree.deletedAt)?.id ||
        null;
      set({ trees, activeTreeId, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },
  addTree: async (tree) => {
    await treeRepository.create(tree as Tree);
    await get().load();
  },
  updateTree: async (id, updates) => {
    await treeRepository.update(id, updates);
    await get().load();
  },
  removeTree: async (id) => {
    await treeRepository.delete(id);
    await get().load();
  },
}));