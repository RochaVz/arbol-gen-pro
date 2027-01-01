// Cliente de sincronización descendente (Fase 8).
// Llama a la Edge Function `pull`, aplica los cambios remotos a Dexie
// y avanza el cursor local.

import { db } from '../db';
import type { EntityType } from '../db/schema';
import type { ChangeLog } from '../db/schema';
import { getAccessToken, supabase } from '../supabase/client';
import { validateRelationshipCandidate } from '../../shared/utils/validation';

const TABLE_MAP: Record<EntityType, any> = {
  tree: db.trees,
  person: db.persons,
  relationship: db.relationships,
  event: db.events,
  photo: db.photos,
  treeMembership: db.treeMemberships,
  treeInvitation: db.treeInvitations,
};

const CURSOR_KEY = 'arbol-gen-pro-pull-cursor-v2';
export const REMOTE_CHANGES_EVENT = 'arbol-gen-pro:remote-changes';

function cursorKey(treeId?: string): string {
  return treeId ? `${CURSOR_KEY}:${encodeURIComponent(treeId)}` : CURSOR_KEY;
}

export function getPullCursor(treeId?: string): number {
  const v = localStorage.getItem(cursorKey(treeId));
  return v ? Number(v) : 0;
}

export function setPullCursor(c: number, treeId?: string): void {
  localStorage.setItem(cursorKey(treeId), String(c));
}

function snakeToCamelKey(k: string): string {
  return k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function rowToEntity(row: any): any {
  const out: any = {};
  for (const [k, v] of Object.entries(row)) {
    out[snakeToCamelKey(k)] = v;
  }
  if (out.deletedAt === undefined && row.deleted_at !== undefined) out.deletedAt = row.deleted_at;
  out.syncStatus = 'synced';
  return out;
}

export interface PullResult {
  ok: boolean;
  applied: number;
  cursor: number;
  message?: string;
}

function notifyRemoteChanges(applied: number): void {
  if (applied > 0 && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(REMOTE_CHANGES_EVENT));
  }
}

async function applyRemoteRow(
  entityType: EntityType,
  row: Record<string, unknown>,
  remoteLogs: ChangeLog[] = [],
): Promise<'applied' | 'skipped' | string> {
  const table = TABLE_MAP[entityType];
  const entity = rowToEntity(row);
  return db.transaction('rw', table, db.syncOutbox, db.changeLog, async () => {
    const pending = await db.syncOutbox.where('[entityType+entityId]').equals([entityType, entity.id]).toArray();
    const existing = await table.get(entity.id);
    if (pending.some((operation) => operation.status !== 'confirmed') || existing?.localOnly ||
      (existing?.serverVersion ?? 0) > (entity.serverVersion ?? 0)) return 'skipped';
    if (entityType === 'relationship' && !entity.deletedAt) {
      const relationships = await db.relationships.toArray();
      const validation = validateRelationshipCandidate(
        entity,
        relationships.filter((relationship) => relationship.id !== entity.id)
      );
      if (!validation.ok) return String(validation.error);
    }
    await table.put(entity);
    const logs = remoteLogs.filter((log) => log.entityType === entityType && log.entityId === entity.id);
    if (logs.length) await db.changeLog.bulkPut(logs);
    return 'applied';
  });
}

export async function pullTreeSnapshot(treeId: string): Promise<PullResult> {
  if (!supabase) return { ok: false, applied: 0, cursor: 0, message: 'Supabase no configurado' };
  const sources: Array<{ entityType: EntityType; table: string }> = [
    { entityType: 'tree', table: 'trees' },
    { entityType: 'person', table: 'persons' },
    { entityType: 'relationship', table: 'relationships' },
    { entityType: 'event', table: 'events' },
    { entityType: 'photo', table: 'photos' },
  ];
  let applied = 0;
  const finish = (ok: boolean, message?: string): PullResult => {
    notifyRemoteChanges(applied);
    return { ok, applied, cursor: 0, message };
  };
  for (const source of sources) {
    let afterId: string | null = null;
    do {
      let query = supabase.from(source.table).select('*')
        .eq(source.entityType === 'tree' ? 'id' : 'tree_id', treeId)
        .order('id').limit(200);
      if (afterId) query = query.gt('id', afterId);
      const { data, error } = await query;
      if (error) return finish(false, `No se pudo descargar ${source.table}: ${error.message}`);
      if (!data) return finish(false, `El servidor no devolvió datos de ${source.table}.`);
      if (source.entityType === 'tree' && data.length === 0) {
        return finish(false, 'No se encontró el árbol compartido o no tienes acceso.');
      }
      for (const row of data) {
        const result = await applyRemoteRow(source.entityType, row);
        if (result === 'applied') applied += 1;
        else if (result !== 'skipped') return finish(false, `Se rechazó una relación recibida del servidor: ${result}`);
      }
      afterId = data.length === 200 ? String(data[data.length - 1].id) : null;
    } while (afterId);
  }
  return finish(true);
}

export async function pullChanges(treeId?: string): Promise<PullResult> {
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) return { ok: false, applied: 0, cursor: getPullCursor(treeId), message: 'Supabase no configurado' };

  const token = await getAccessToken();
  if (!token) return { ok: false, applied: 0, cursor: getPullCursor(treeId), message: 'Sin sesion' };

  const url = `${base.replace(/\/$/, '')}/functions/v1/pull`;
  let cursor = getPullCursor(treeId);
  let applied = 0;
  let hasMore = true;
  let relationshipValidationError: string | null = null;
  const finish = (result: PullResult): PullResult => {
    notifyRemoteChanges(applied);
    return result;
  };

  while (hasMore) {
    const pageCursor = cursor;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
        },
        body: JSON.stringify({ since: cursor, treeId: treeId ?? null, limit: 200 }),
      });
    } catch (e) {
      return finish({
        ok: false,
        applied,
        cursor,
        message: String((e as Error)?.message ?? e),
      });
    }

    if (!res.ok) {
      return finish({ ok: false, applied, cursor, message: `HTTP ${res.status}` });
    }

    const data = await res.json();
    const entities = data.entities ?? {};
    const remoteLogs = (data.changeLogs ?? []).map((row: any): ChangeLog => ({
      id: row.id,
      treeId: row.tree_id ?? undefined,
      entityType: row.entity_type,
      entityId: row.entity_id,
      operation: row.operation,
      timestamp: row.timestamp,
      userId: row.user_id,
      payload: row.payload ?? null,
      source: 'remote',
    }));
    const nextCursor = typeof data.cursor === 'number' ? data.cursor : cursor;

    for (const [et, rows] of Object.entries(entities)) {
      const table = TABLE_MAP[et as EntityType];
      if (!table) continue;
      for (const row of rows as any[]) {
        const result = await applyRemoteRow(et as EntityType, row, remoteLogs);
        if (result === 'applied') applied += 1;
        else if (result !== 'skipped') relationshipValidationError = result;
        if (relationshipValidationError) break;
      }
      if (relationshipValidationError) break;
    }

    if (relationshipValidationError) {
      return finish({
        ok: false,
        applied,
        cursor,
        message: `Se rechazó una relación recibida del servidor para proteger el árbol: ${relationshipValidationError}.`,
      });
    }

    if (nextCursor > cursor) {
      cursor = nextCursor;
      setPullCursor(cursor, treeId);
    }
    hasMore = data.hasMore === true && nextCursor > pageCursor;
  }

  return finish({ ok: true, applied, cursor });
}
