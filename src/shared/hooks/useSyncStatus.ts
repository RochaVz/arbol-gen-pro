import { useEffect, useState } from 'react';
import { readSyncQueueCounts, deriveSyncStatus, syncEngine } from '../../core/sync';
import type { SyncQueueCounts, SyncVisualStatus, SyncProgress } from '../../core/sync/syncEngine';

export interface FriendlySyncStatus {
  label: string;
  detail: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}

export function describeSyncStatus(
  status: SyncVisualStatus,
  counts: SyncQueueCounts,
  online: boolean,
  photoError?: string | null
): FriendlySyncStatus {
  if (!online || status === 'offline') {
    return {
      label: 'Guardado en este equipo',
      detail: counts.pending + counts.inFlight > 0
        ? 'Sin internet. Los cambios esperan para enviarse.'
        : 'Sin internet. Puedes seguir consultando el álbum.',
      tone: 'neutral',
    };
  }
  if (status === 'syncing') {
    return {
      label: 'Sincronizando recuerdos',
      detail: counts.pending > 0 ? 'Enviando cambios pendientes…' : 'Comprobando cambios…',
      tone: 'neutral',
    };
  }
  if (status === 'conflict') {
    return {
      label: 'Hay cambios por revisar',
      detail: 'No se ha aplicado una modificación automática.',
      tone: 'warning',
    };
  }
  if (status === 'error') {
    return {
      label: 'No se pudo sincronizar',
      detail: photoError ?? ((counts.invalidRelationships ?? 0) > 0
        ? `${counts.invalidRelationships} relación${counts.invalidRelationships === 1 ? '' : 'es'} ${counts.invalidRelationships === 1 ? 'no se envió' : 'no se enviaron'}. Corrige el vínculo y vuelve a sincronizar.`
        : counts.failed > 0
        ? `${counts.failed} cambio${counts.failed === 1 ? '' : 's'} necesita ayuda.`
        : 'Revisa la conexión e inténtalo de nuevo.'),
      tone: 'danger',
    };
  }
  if (status === 'pending') {
    const total = counts.pending + counts.inFlight;
    return {
      label: 'Cambios esperando sincronización',
      detail: `${total} cambio${total === 1 ? '' : 's'} pendiente${total === 1 ? '' : 's'} de confirmar.`,
      tone: 'warning',
    };
  }
  return {
    label: 'Todo guardado con seguridad',
    detail: 'Este álbum está actualizado en este equipo.',
    tone: 'success',
  };
}

export function useSyncStatus() {
  const [counts, setCounts] = useState<SyncQueueCounts>({
    pending: 0, inFlight: 0, failed: 0, blocked: 0, confirmed: 0, total: 0,
  });
  const [online, setOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [status, setStatus] = useState<SyncVisualStatus>('synced');
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const refresh = async () => {
    const c = await readSyncQueueCounts();
    setCounts(c);
    const on = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setOnline(on);
    const photoFailure = syncEngine.getPhotoError();
    setPhotoError(photoFailure);
    setStatus(on && !syncing && photoFailure ? 'error' : deriveSyncStatus(c, on, syncing));
  };

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 2000);
    const handleOnline = () => { setOnline(true); void refresh(); };
    const handleOffline = () => { setOnline(false); void refresh(); };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    syncEngine.setProgressListener((p) => setProgress(p));
    return () => {
      window.clearInterval(id);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      syncEngine.setProgressListener(null);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncing]);

  const syncNow = async () => {
    setSyncing(true);
    try {
      const res = await syncEngine.syncNow();
      await refresh();
      return res;
    } finally {
      setSyncing(false);
    }
  };

  return { status, counts, online, syncing, progress, photoError, refresh, syncNow };
}

