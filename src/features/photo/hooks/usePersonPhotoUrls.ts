import { useMemo } from 'react';
import type { Photo } from '../../../core/db/schema';
import { usePhotoUrls } from './usePhotoUrls';

export function usePersonPhotoUrls(photos: Photo[], treeId: string, localUrls: Record<string, string>) {
  const latestPhotos = useMemo(() => {
    const latest = new Map<string, Photo>();
    for (const photo of photos) {
      if (photo.deletedAt || !photo.personId || (treeId && photo.treeId !== treeId)) continue;
      const current = latest.get(photo.personId);
      if (!current || photo.createdAt > current.createdAt) latest.set(photo.personId, photo);
    }
    return [...latest.values()];
  }, [photos, treeId]);

  const result = usePhotoUrls(latestPhotos);
  const urls = useMemo(() => {
    const merged = { ...localUrls };
    for (const photo of latestPhotos) {
      if (photo.personId && result.urls[photo.id]) merged[photo.personId] = result.urls[photo.id];
    }
    return merged;
  }, [localUrls, latestPhotos, result.urls]);

  return { urls, failedIds: result.failedIds };
}
