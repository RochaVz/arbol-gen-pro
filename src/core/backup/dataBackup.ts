import { db } from '../db';
import type {
  AuditLogEntry, ChangeLog, Event, FamilyHeraldry, Person, Photo, PhotoBlob,
  Relationship, SyncOperation, Tree, TreeInvitation, TreeMembership,
} from '../db/schema';

const BACKUP_VERSION = 1;
const MAX_BACKUP_BYTES = 100 * 1024 * 1024;

interface SerializedPhotoBlob extends Omit<PhotoBlob, 'blob'> {
  blob: string;
  mimeType: string;
}

export interface ArbolBackup {
  format: 'arbol-gen-pro-backup';
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: {
    trees: Tree[];
    persons: Person[];
    relationships: Relationship[];
    events: Event[];
    photos: Photo[];
    familyHeraldry: FamilyHeraldry[];
    treeMemberships: TreeMembership[];
    treeInvitations: TreeInvitation[];
    photoBlobs: SerializedPhotoBlob[];
    syncOutbox: SyncOperation[];
    conflictSnapshots: Array<{ operationId: string; server: unknown; createdAt: number }>;
    auditLog: AuditLogEntry[];
    changeLog: ChangeLog[];
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function blobToBytes(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer la fotografía.'));
    reader.readAsArrayBuffer(blob);
  });
}

function base64ToBlob(value: string, type = 'application/octet-stream'): Blob {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireArray(data: Record<string, unknown>, key: string): unknown[] {
  const value = data[key];
  if (!Array.isArray(value)) throw new Error(`El respaldo no contiene una lista válida de "${key}".`);
  return value;
}

function parseBackup(value: unknown): ArbolBackup {
  if (!isRecord(value) || value.format !== 'arbol-gen-pro-backup' || value.version !== BACKUP_VERSION) {
    throw new Error('Formato o versión de respaldo no compatibles.');
  }
  if (typeof value.exportedAt !== 'string' || !isRecord(value.data)) {
    throw new Error('El respaldo está incompleto o dañado.');
  }

  const keys: Array<keyof ArbolBackup['data']> = [
    'trees', 'persons', 'relationships', 'events', 'photos', 'familyHeraldry',
    'treeMemberships', 'treeInvitations', 'photoBlobs', 'syncOutbox',
    'conflictSnapshots', 'auditLog', 'changeLog',
  ];
  for (const key of keys) requireArray(value.data, key);

  for (const row of value.data.photoBlobs as unknown[]) {
    if (!isRecord(row) || typeof row.id !== 'string' || typeof row.blob !== 'string') {
      throw new Error('El respaldo contiene una fotografía no válida.');
    }
  }
  return value as unknown as ArbolBackup;
}

export async function exportLocalBackup(): Promise<ArbolBackup> {
  const photoBlobs = await db.photoBlobs.toArray();
  const serializedBlobs: SerializedPhotoBlob[] = await Promise.all(
    photoBlobs.map(async ({ blob, ...row }) => ({
      ...row,
      blob: bytesToBase64(await blobToBytes(blob)),
      mimeType: blob.type,
    }))
  );

  return {
    format: 'arbol-gen-pro-backup',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      trees: await db.trees.toArray(),
      persons: await db.persons.toArray(),
      relationships: await db.relationships.toArray(),
      events: await db.events.toArray(),
      photos: await db.photos.toArray(),
      familyHeraldry: await db.familyHeraldry.toArray(),
      treeMemberships: await db.treeMemberships.toArray(),
      treeInvitations: await db.treeInvitations.toArray(),
      photoBlobs: serializedBlobs,
      syncOutbox: await db.syncOutbox.toArray(),
      conflictSnapshots: await db.conflictSnapshots.toArray(),
      auditLog: await db.auditLog.toArray(),
      changeLog: await db.changeLog.toArray(),
    },
  };
}

export async function downloadLocalBackup(): Promise<void> {
  const backup = await exportLocalBackup();
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `arbol-gen-pro-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function readBackupFile(file: File): Promise<ArbolBackup> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('El archivo supera el límite de 100 MB.');
  const text = await file.text();
  try {
    return parseBackup(JSON.parse(text));
  } catch (cause) {
    if (cause instanceof SyntaxError) throw new Error('El archivo no contiene JSON válido.');
    throw cause;
  }
}

export async function importLocalBackup(backup: ArbolBackup): Promise<void> {
  parseBackup(backup);
  const { data } = backup;
  const photoBlobs = data.photoBlobs.map(({ blob, mimeType, ...row }) => ({
    ...row,
    blob: base64ToBlob(blob, mimeType),
  }));
  const tables = [
    db.trees, db.persons, db.relationships, db.events, db.photos, db.familyHeraldry,
    db.treeMemberships, db.treeInvitations, db.photoBlobs, db.syncOutbox,
    db.conflictSnapshots, db.auditLog, db.changeLog,
  ];

  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((table) => table.clear()));
    await db.trees.bulkPut(data.trees);
    await db.persons.bulkPut(data.persons);
    await db.relationships.bulkPut(data.relationships);
    await db.events.bulkPut(data.events);
    await db.photos.bulkPut(data.photos);
    await db.familyHeraldry.bulkPut(data.familyHeraldry);
    await db.treeMemberships.bulkPut(data.treeMemberships);
    await db.treeInvitations.bulkPut(data.treeInvitations);
    await db.photoBlobs.bulkPut(photoBlobs);
    await db.syncOutbox.bulkPut(data.syncOutbox);
    await db.conflictSnapshots.bulkPut(data.conflictSnapshots);
    await db.auditLog.bulkPut(data.auditLog);
    await db.changeLog.bulkPut(data.changeLog);
  });
}
