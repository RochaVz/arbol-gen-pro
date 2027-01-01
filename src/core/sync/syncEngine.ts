import { db } from '../db';
import type { SyncOperation, EntityType, Relationship } from '../db/schema';
import type { Table } from 'dexie';
import { sendOperation } from './syncClient';
import { pullChanges } from './pullClient';
import { getAccessToken, getCurrentUserId } from '../supabase/client';
import { isUuid } from '../../shared/utils/uuid';
import { validateRelationshipCandidate } from '../../shared/utils/validation';
import { uploadSharedPhotos } from '../../features/photo/services/photoStorage';

export type SyncVisualStatus = 'offline' | 'synced' | 'pending' | 'syncing' | 'conflict' | 'error';

export interface SyncQueueCounts {
  pending: number;
  inFlight: number;
  failed: number;
  invalidRelationships?: number;
  blocked: number;
  confirmed: number;
  total: number;
}

export async function readSyncQueueCounts(): Promise<SyncQueueCounts> {
  const ops: SyncOperation[] = await db.syncOutbox.toArray();
  const counts: SyncQueueCounts = {
    pending: 0,
    inFlight: 0,
    failed: 0,
    invalidRelationships: 0,
    blocked: 0,
    confirmed: 0,
    total: ops.length,
  };
  for (const op of ops) {
    switch (op.status) {
      case 'pending': counts.pending += 1; break;
      case 'in_flight': counts.inFlight += 1; break;
      case 'failed': counts.failed += 1; break;
      case 'blocked': counts.blocked += 1; break;
      case 'confirmed': counts.confirmed += 1; break;
      default: break;
    }
    if (op.status === 'failed' && isInvalidRelationshipOperation(op)) {
      counts.invalidRelationships = (counts.invalidRelationships ?? 0) + 1;
    }
  }
  return counts;
}

export function deriveSyncStatus(counts: SyncQueueCounts, online: boolean, syncing = false): SyncVisualStatus {
  if (!online) return 'offline';
  if (syncing) return 'syncing';
  if (counts.blocked > 0) return 'conflict';
  if (counts.failed > 0) return 'error';
  if (counts.pending > 0 || counts.inFlight > 0) return 'pending';
  return 'synced';
}

export interface SyncProgress {
  done: number;
  total: number;
}

export interface SyncNowResult { ok: boolean; message: string; status: SyncVisualStatus; }


const MAX_RETRIES = 5;

function tableFor(entityType: EntityType): Table<any, string> | null {
  switch (entityType) {
    case 'tree': return db.trees;
    case 'person': return db.persons;
    case 'relationship': return db.relationships;
    case 'event': return db.events;
    case 'photo': return db.photos;
    case 'treeMembership': return db.treeMemberships;
    case 'treeInvitation': return db.treeInvitations;
    default: return null;
  }
}

function isInvalidRelationshipOperation(operation: SyncOperation): boolean {
  return operation.entityType === 'relationship'
    && operation.lastError?.startsWith('invalid_relationship:') === true;
}

export class SyncEngine {
  private syncing = false;
  private started = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private listeners: Array<() => void> = [];
  private photoError: string | null = null;
  progress: SyncProgress | null = null;
  private progressListener: ((p: SyncProgress | null) => void) | null = null;

  setProgressListener(cb: ((p: SyncProgress | null) => void) | null): void {
    this.progressListener = cb;
  }

  private emitProgress(p: SyncProgress | null): void {
    this.progress = p;
    this.progressListener?.(p);
  }

  isSyncing(): boolean { return this.syncing; }
  isStarted(): boolean { return this.started; }
  getPhotoError(): string | null { return this.photoError; }

  async syncNow(): Promise<SyncNowResult> {
    if (this.syncing) {
      const counts = await readSyncQueueCounts();
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      return { ok: true, message: 'Sincronizacion ya en curso.', status: deriveSyncStatus(counts, online, true) };
    }
    this.syncing = true;
    this.emitProgress(null);
    try {
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const counts0 = await readSyncQueueCounts();
      if (!online) {
        return { ok: false, message: 'Sin conexion: los cambios se enviaran al recuperar la red.', status: 'offline' };
      }

      const token = await getAccessToken();
      if (!token) {
        return { ok: false, message: 'Sin sesion: inicia sesion para sincronizar.', status: deriveSyncStatus(counts0, online, false) };
      }

      await this.recoverInvalidRelationshipOperations();
      let invalidRelationshipBlocked = (await db.syncOutbox.where('status').equals('failed').toArray())
        .some(isInvalidRelationshipOperation);

      const confirmedOps = await db.syncOutbox.where('status').equals('confirmed').toArray();
      const confirmedIds = new Set(confirmedOps.map((o) => o.operationId));

      const pendingOps: SyncOperation[] = await db.syncOutbox
        .where('status').equals('pending').toArray();
      const now = Date.now();

      const runnable = pendingOps
        .filter((op) =>
          (!op.nextRetryAt || op.nextRetryAt <= now)
          && (op.dependsOn ?? []).every((d) => confirmedIds.has(d))
        )
        .sort((a, b) => a.createdAt - b.createdAt);

      if (runnable.length === 0) {
        const pull = await pullChanges();
        if (!pull.ok) {
          return {
            ok: false,
            message: `Pull fallido: ${pull.message ?? 'error desconocido'}`,
            status: 'error',
          };
        }
        if (invalidRelationshipBlocked) {
          return {
            ok: false,
            message: 'Hay relaciones locales inconsistentes pendientes de revisión; no se enviaron al servidor.',
            status: 'error',
          };
        }
        const photos = await this.uploadSharedPhotos();
        if (!photos.ok) return { ok: false, message: photos.message, status: 'error' };
        const counts = await readSyncQueueCounts();
        return { ok: true, message: counts0.pending + counts0.inFlight > 0
          ? 'Operaciones bloqueadas por dependencias.'
          : counts.pending + counts.inFlight > 0 ? 'Fotografías pendientes de registrar.' : 'Todo esta sincronizado.', status: deriveSyncStatus(counts, online, false) };
      }

      this.emitProgress({ done: 0, total: runnable.length });

      for (let i = 0; i < runnable.length; i++) {
        let op = runnable[i];
        if (op.entityType === 'relationship' && op.operationType !== 'delete') {
          const payload = op.payload && typeof op.payload === 'object' && !Array.isArray(op.payload)
            ? op.payload as Partial<Relationship>
            : null;
          const relationships = await db.relationships.toArray();
          const existing = relationships.filter((relationship) => relationship.id !== op.entityId);
          let validationError = payload?.id === op.entityId
            ? this.validateRelationshipPayload(payload, existing)
            : 'relationship operation payload is missing or has a mismatched id';

          if (validationError) {
            const current = await db.relationships.get(op.entityId);
            if (current) {
              const currentError = this.validateRelationshipPayload(current, existing);
              if (!currentError) {
                op = { ...op, payload: { ...current } };
                await db.syncOutbox.update(op.operationId, { payload: { ...current } });
                validationError = null;
              }
            }
          }

          if (validationError) {
            await this.blockInvalidRelationshipOperations(op, validationError);
            invalidRelationshipBlocked = true;
            this.emitProgress({ done: i + 1, total: runnable.length });
            continue;
          }
        }
        await db.syncOutbox.update(op.operationId, { status: 'in_flight' });

        const result = await sendOperation(op);

        if (result.kind === 'applied' || result.kind === 'alreadyProcessed') {
          const sv = result.serverVersion;
          const table = tableFor(op.entityType);
          await db.transaction('rw', [...(table ? [table] : []), db.syncOutbox], async () => {
            if (table && sv != null) {
              const row = await table.get(op.entityId);
              const related = await db.syncOutbox
                .where('[entityType+entityId]').equals([op.entityType, op.entityId]).toArray();
              const newer = related.filter((candidate) =>
                candidate.operationId !== op.operationId
                && (candidate.status === 'pending' || candidate.status === 'in_flight' || candidate.status === 'blocked')
              );
              if (row) {
                await table.update(op.entityId, {
                  serverVersion: sv,
                  syncStatus: newer.length ? 'pending' : 'synced',
                });
              }
              for (const candidate of newer) {
                if (candidate.status === 'pending') {
                  await db.syncOutbox.update(candidate.operationId, {
                    baseServerVersion: sv,
                    nextRetryAt: undefined,
                  });
                }
              }
            }
            await db.syncOutbox.update(op.operationId, {
              status: 'confirmed',
              lastError: null,
              nextRetryAt: undefined,
            });
          });
          confirmedIds.add(op.operationId);
        } else if (result.kind === 'conflict') {
          await db.syncOutbox.update(op.operationId, { status: 'blocked', lastError: result.conflictKind ?? 'conflict' });
          if (result.server) {
            await db.conflictSnapshots.put({ operationId: op.operationId, server: result.server, createdAt: Date.now() });
          }
          const table = tableFor(op.entityType);
          if (table) {
            const row = await table.get(op.entityId);
            if (row) await table.update(op.entityId, { syncStatus: 'conflict' });
          }
        } else if (result.kind === 'noSession') {
          await db.syncOutbox.update(op.operationId, { status: 'pending' });
          break;
        } else {
          const opRow = await db.syncOutbox.get(op.operationId);
          const newRetry = (opRow?.retryCount ?? op.retryCount) + 1;
          const terminal = newRetry >= MAX_RETRIES || (result.kind === 'failed' && !result.retryable);
          await db.syncOutbox.update(op.operationId, {
            status: terminal ? 'failed' : 'pending',
            retryCount: newRetry,
            lastError: result.kind === 'failed' ? (result.errorCode ?? 'error') : result.message,
            nextRetryAt: terminal ? undefined : Date.now() + Math.min(2 ** newRetry * 1000, 60_000),
          });
        }
        this.emitProgress({ done: i + 1, total: runnable.length });
      }

      const pull = await pullChanges();
      if (!pull.ok) {
        return {
          ok: false,
          message: `Push completado; pull fallido: ${pull.message ?? 'error desconocido'}`,
          status: 'error',
        };
      }

      if (invalidRelationshipBlocked) {
        return {
          ok: false,
          message: 'Hay relaciones locales inconsistentes pendientes de revisión; no se enviaron al servidor.',
          status: 'error',
        };
      }
      const photos = await this.uploadSharedPhotos();
      if (!photos.ok) return { ok: false, message: photos.message, status: 'error' };
      const counts = await readSyncQueueCounts();
      const status = deriveSyncStatus(counts, online, false);
      return { ok: true, message: status === 'pending' ? 'Hay cambios pendientes de sincronización.' : 'Sincronizacion completada.', status };
    } finally {
      this.emitProgress(null);
      this.syncing = false;
    }
  }

  private async uploadSharedPhotos(): Promise<{ ok: boolean; message: string }> {
    try {
      const result = await uploadSharedPhotos();
      this.photoError = result.ok ? null : result.message ?? 'No se pudieron compartir las fotografías.';
      return { ok: result.ok, message: result.message ?? '' };
    } catch (error) {
      console.error('[SyncEngine] Error al compartir fotografías', error);
      this.photoError = 'No se pudieron compartir las fotografías. Se reintentará sin borrar las copias locales.';
      return { ok: false, message: this.photoError };
    }
  }

  private validateRelationshipPayload(
    candidate: Partial<Relationship>,
    existing: Relationship[]
  ): string | null {
    const validation = validateRelationshipCandidate(candidate, existing);
    return validation.ok ? null : String(validation.error);
  }

  private async blockInvalidRelationshipOperations(
    operation: SyncOperation,
    reason: string
  ): Promise<void> {
    const related = await db.syncOutbox
      .where('[entityType+entityId]').equals(['relationship', operation.entityId]).toArray();
    await db.transaction('rw', db.syncOutbox, async () => {
      for (const candidate of related) {
        if (candidate.status === 'pending' || candidate.status === 'in_flight') {
          await db.syncOutbox.update(candidate.operationId, {
            status: 'failed',
            lastError: `invalid_relationship:${reason}`,
            nextRetryAt: undefined,
          });
        }
      }
    });
  }

  private async recoverInvalidRelationshipOperations(): Promise<void> {
    const failed = await db.syncOutbox.where('status').equals('failed').toArray();
    for (const operation of failed.filter(isInvalidRelationshipOperation)) {
      if (operation.operationType === 'delete') continue;
      await db.transaction('rw', [db.relationships, db.syncOutbox], async () => {
        const latestOperation = await db.syncOutbox.get(operation.operationId);
        const current = await db.relationships.get(operation.entityId);
        if (
          !latestOperation || latestOperation.status !== 'failed'
          || !isInvalidRelationshipOperation(latestOperation)
          || !current || current.deletedAt
        ) return;

        const relationships = await db.relationships.toArray();
        const validationError = this.validateRelationshipPayload(
          current,
          relationships.filter((relationship) => relationship.id !== current.id)
        );
        if (validationError) return;

        await db.syncOutbox.update(operation.operationId, {
          status: 'pending',
          payload: { ...current },
          retryCount: 0,
          lastError: null,
          nextRetryAt: undefined,
        });
        await db.relationships.update(current.id, { syncStatus: 'pending' });
      });
    }
  }

  // Recuperación tras reinicio: in_flight -> pending.
  async recover(): Promise<void> {
    const inflight = await db.syncOutbox.where('status').equals('in_flight').toArray();
    for (const op of inflight) {
      await db.syncOutbox.update(op.operationId, { status: 'pending' });
    }
    const all = await db.syncOutbox.toArray();
    for (const op of all) {
      if (!isUuid(op.operationId) || !isUuid(op.entityId)) {
        await db.syncOutbox.update(op.operationId, { status: 'failed', lastError: 'corrupt_operation' });
      }
      // Migration: replace invalid/placeholder ownerId with proper UUID in payload
      if (op.payload && typeof op.payload === 'object' && !Array.isArray(op.payload)) {
        const payload = op.payload as Record<string, unknown>;
        // Replace 'local-user' or any non-UUID ownerId with the current user's UUID
        if (payload.ownerId === 'local-user' || (!isUuid(payload.ownerId) && payload.ownerId !== undefined)) {
          payload.ownerId = await getCurrentUserId();
          await db.syncOutbox.update(op.operationId, { payload });
        }
      }
    }
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    void this.recover().then(() => {
      setTimeout(() => { void this.syncNow(); }, 1000);
    });

    if (typeof window !== 'undefined') {
      const onlineHandler = () => { void this.syncNow(); };
      const focusHandler = () => { void this.syncNow(); };
      const visibilityHandler = () => {
        if (document.visibilityState === 'visible') void this.syncNow();
      };
      window.addEventListener('online', onlineHandler);
      window.addEventListener('focus', focusHandler);
      document.addEventListener('visibilitychange', visibilityHandler);
      this.listeners.push(() => window.removeEventListener('online', onlineHandler));
      this.listeners.push(() => window.removeEventListener('focus', focusHandler));
      this.listeners.push(() => document.removeEventListener('visibilitychange', visibilityHandler));

      this.intervalId = setInterval(() => { void this.syncNow(); }, 30000);

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then((reg: any) => {
          if (reg && 'sync' in reg) {
            reg.sync.register('arbol-gen-pro-sync').catch(() => { /* ignore */ });
          }
        }).catch(() => { /* ignore */ });
      }
    }
  }

  async pullNow(treeId?: string): Promise<void> {
    await pullChanges(treeId).catch(() => { /* ignore */ });
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    for (const off of this.listeners) off();
    this.listeners = [];
  }
}

export const syncEngine = new SyncEngine();


