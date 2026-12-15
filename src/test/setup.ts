import { vi } from 'vitest'

// Mock the store module globally before any test runs
vi.mock('../../store', () => ({
  useAppStore: () => ({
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
    setActiveTreeId: () => {},
    load: async () => {},
    addParent: async () => {},
    addChild: async () => {},
  }),
}))