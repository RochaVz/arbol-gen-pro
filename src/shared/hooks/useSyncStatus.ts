import { useState } from 'react';

export type SyncVisualStatus = 'offline' | 'syncing' | 'conflict' | 'error' | 'pending' | 'synced';

export interface SyncQueueCounts {
  pending: number;
  inFlight: number;
  failed: number;
  blocked: number;
  confirmed: number;
  total: number;
  invalidRelationships?: number;
}

export interface SyncProgress {
  phase: 'idle' | 'outbox' | 'photos' | 'pull';
  total: number;
  sent: number;
  failed: number;
  pulled: number;
}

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
  void status;
  void counts;
  void photoError;
  return {
    label: 'Guardado en este equipo',
    detail: online
      ? 'Tus cambios locales están disponibles sin conexión.'
      : 'Sin conexión. Puedes seguir trabajando con tus datos locales.',
    tone: 'success',
  };
}

export function useSyncStatus() {
  const [counts] = useState<SyncQueueCounts>({
    pending: 0, inFlight: 0, failed: 0, blocked: 0, confirmed: 0, total: 0,
  });
  const [online] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  return {
    status: 'synced' as SyncVisualStatus,
    counts,
    online,
    syncing: false,
    progress: null,
    photoError: null,
    refresh: async () => undefined,
    syncNow: async () => ({ ok: true, sent: 0, failed: 0, pulled: 0 }),
  };
}

