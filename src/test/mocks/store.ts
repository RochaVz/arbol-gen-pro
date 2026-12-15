import { create } from 'zustand'

interface MockAppState {
  trees: any[]
  persons: any[]
  relationships: any[]
  events: any[]
  photos: any[]
  personPhotoUrls: Record<string, string>
  activeTreeId: string
  loading: boolean
  error: string | null
  canUndo: boolean
  canRedo: boolean
  undo: () => any
  redo: () => any
  setActiveTreeId: (id: string) => void
  load: () => Promise<void>
  addParent: (op: any) => Promise<void>
  addChild: (op: any) => Promise<void>
}

export const useAppStore = create<MockAppState>((set) => ({
  trees: [],
  persons: [],
  relationships: [],
  events: [],
  photos: [],
  personPhotoUrls: {},
  activeTreeId: '',
  loading: false,
  error: null,
  canUndo: false,
  canRedo: false,
  undo: () => null,
  redo: () => null,
  setActiveTreeId: (id: string) => set({ activeTreeId: id }),
  load: async () => {},
  addParent: async () => {},
  addChild: async () => {},
}))