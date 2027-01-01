import { useEffect, useState } from 'react';
import type { Photo } from '../../../core/db/schema';
import { getPhotoBlobs, getSignedPhotoUrl } from '../services/photoStorage';
import { sharedPhotosEnabled } from '../config';

export function usePhotoUrls(photos: Photo[], variant: 'thumbnail' | 'original' = 'thumbnail') {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const objectUrls: string[] = [];
    const retry = () => setRevision((value) => value + 1);
    window.addEventListener('online', retry);
    async function load() {
      const next: Record<string, string> = {};
      const failed: string[] = [];
      let nextRefresh = Infinity;
      await Promise.all(photos.map(async (photo) => {
        try {
          const blobs = await getPhotoBlobs(photo.id);
          if (cancelled) return;
          const local = variant === 'original'
            ? blobs.find((item) => item.kind === 'original' && !item.deletedAt)
            : blobs.find((item) => item.kind === 'thumbnail' && !item.deletedAt) ??
              blobs.find((item) => !item.deletedAt);
          if (local?.blob) {
            const url = URL.createObjectURL(local.blob);
            objectUrls.push(url);
            next[photo.id] = url;
          } else if (photo.r2Key && sharedPhotosEnabled()) {
            const signed = await getSignedPhotoUrl(photo.r2Key, variant);
            if (signed.expiresAt <= Date.now()) throw new Error('expired_photo_url');
            next[photo.id] = signed.url;
            nextRefresh = Math.min(nextRefresh, signed.expiresAt - Date.now() - 60_000);
          } else if (photo.thumbnailUrl || photo.url) {
            next[photo.id] = (variant === 'original' ? photo.url ?? photo.thumbnailUrl : photo.thumbnailUrl ?? photo.url) ?? '';
          } else {
            failed.push(photo.id);
          }
        } catch {
          failed.push(photo.id);
        }
      }));
      if (cancelled) return;
      setUrls(next);
      setFailedIds(failed);
      setLoading(false);
      if (failed.length) nextRefresh = Math.min(nextRefresh, 60_000);
      if (Number.isFinite(nextRefresh)) timer = setTimeout(retry, Math.max(1000, nextRefresh));
    }
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener('online', retry);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photos, revision, variant]);

  return { urls, failedIds, loading };
}
