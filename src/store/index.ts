/**
 * App-wide store re-exports for convenience imports.
 * 
 * This file provides a centralized import point for all Zustand stores,
 * allowing components to import `useAppStore` instead of individual store hooks.
 * 
 * Note: For most use cases, import directly from the specific store file
 * (e.g., `usePersonStore`, `useTreeStore`, `useUiStore`) for better tree-shaking.
 */

import { usePersonStore } from './personStore';
import { useTreeStore } from './treeStore';
import { useUiStore } from './uiStore';

export { usePersonStore } from './personStore';
export { useTreeStore } from './treeStore';
export { useUiStore } from './uiStore';

export const useAppStore = () => {
  const personStore = usePersonStore();
  const treeStore = useTreeStore();
  const uiStore = useUiStore();

  return {
    persons: personStore.persons,
    relationships: personStore.relationships,
    events: personStore.events,
    photos: personStore.photos,
    trees: treeStore.trees,
    activeTreeId: treeStore.activeTreeId,
    darkMode: uiStore.darkMode,
    isLoading: uiStore.isLoading,
    setSelectedPerson: personStore.setSelectedPerson,
    addPerson: personStore.addPerson,
    updatePerson: personStore.updatePerson,
    removePerson: personStore.removePerson,
    addRelationship: personStore.addRelationship,
    addEvent: personStore.addEvent,
    addPhoto: personStore.addPhoto,
    setActiveTreeId: treeStore.setActiveTreeId,
    addTree: treeStore.addTree,
    updateTree: treeStore.updateTree,
    removeTree: treeStore.removeTree,
    setDarkMode: uiStore.setDarkMode,
    setIsLoading: uiStore.setIsLoading,
    addToast: uiStore.addToast,
    removeToast: uiStore.removeToast,
    clearToasts: uiStore.clearToasts,
  };
};