import { create } from 'zustand';

interface MockPersonState {
  persons: unknown[];
  relationships: unknown[];
  events: unknown[];
  photos: unknown[];
  personPhotoUrls: Record<string, string>;
  load: () => Promise<void>;
}

interface MockTreeState {
  trees: unknown[];
  activeTreeId: string | null;
  setActiveTreeId: (id: string | null) => void;
  load: () => Promise<void>;
}

export const usePersonStore = create<MockPersonState>((set) => ({
  persons: [],
  relationships: [],
  events: [],
  photos: [],
  personPhotoUrls: {},
  load: async () => set({}),
}));

export const useTreeStore = create<MockTreeState>((set) => ({
  trees: [],
  activeTreeId: null,
  setActiveTreeId: (id) => set({ activeTreeId: id }),
  load: async () => set({}),
}));