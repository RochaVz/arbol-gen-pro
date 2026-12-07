import { Dexie, type Table } from 'dexie';
import type {
  Tree, Person, Relationship, Event, Photo, SyncOperation,
  TreeMembership, TreeInvitation, PhotoBlob, AuditLogEntry, ChangeLog,
  FamilyHeraldry
} from './schema';

import { uuidv7 } from '../../shared/utils/uuid';
import { assertEntityIdentities, assertOperationIdentities, migrateLegacyIdentities } from './identity';

export class Database extends Dexie {
  declare trees: Table<Tree, string>;
  declare persons: Table<Person, string>;
  declare relationships: Table<Relationship, string>;
  declare events: Table<Event, string>;
  declare photos: Table<Photo, string>;
  declare familyHeraldry: Table<FamilyHeraldry, string>;
  declare syncOutbox: Table<SyncOperation, string>;
  get syncOperations(): Table<SyncOperation, string> {
    return this.syncOutbox;
  }
  declare treeMemberships: Table<TreeMembership, string>;
  declare treeInvitations: Table<TreeInvitation, string>;
  declare photoBlobs: Table<PhotoBlob, string>;
  declare auditLog: Table<AuditLogEntry, string>;
  declare changeLog: Table<ChangeLog, string>;


  declare conflictSnapshots: Table<{ operationId: string; server: any; createdAt: number }, string>;

  constructor() {
    super('arbol-gen-pro-db');
    this.version(1).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind'
    });

    this.version(2).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind',
      conflictSnapshots: 'operationId',
    });

    this.version(3).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind',
      conflictSnapshots: 'operationId',
      auditLog: 'id, treeId, entityType, action, createdAt',
    });

    this.version(4).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind',
      conflictSnapshots: 'operationId',
      auditLog: 'id, treeId, entityType, action, createdAt',
    }).upgrade(async (transaction) => {
      await migrateLegacyIdentities(transaction);
    });

    this.version(5).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind',
      conflictSnapshots: 'operationId',
      auditLog: 'id, treeId, entityType, action, createdAt',
    }).upgrade(async (transaction) => {
      for (const tableName of [
        'trees', 'persons', 'relationships', 'events', 'photos',
        'treeMemberships', 'treeInvitations', 'photoBlobs', 'auditLog',
      ]) {
        const table = transaction.table(tableName);
        const rows = await table.toArray();
        if (rows.length) {
          await table.bulkPut(rows.map((row) => ({ ...row, deletedBy: row.deletedBy ?? null })));
        }
      }
    });

    this.version(6).stores({
      trees: 'id, ownerId, deletedAt',
      persons: 'id, treeId, deletedAt',
      relationships: 'id, treeId, deletedAt',
      events: 'id, treeId, deletedAt',
      photos: 'id, treeId, personId, deletedAt',
      familyHeraldry: 'id, familyTreeId, generationStatus, isCover',
      syncOutbox: 'operationId, status, [entityType+entityId], createdAt',
      treeMemberships: 'id, treeId, userId',
      treeInvitations: 'id, treeId',
      photoBlobs: 'id, photoId, kind',
      conflictSnapshots: 'operationId',
      auditLog: 'id, treeId, entityType, action, createdAt',
      changeLog: 'id, treeId, entityType, entityId, operation, timestamp, userId, source',
    });

    const entityTables: Array<Table<any, string>> = [
      this.trees, this.persons, this.relationships, this.events, this.photos,
      this.treeMemberships, this.treeInvitations, this.photoBlobs, this.auditLog
    ];

    for (const table of entityTables) {
      table.hook('creating', (_primKey, obj) => {
        const now = Date.now();
        if (!obj.id) obj.id = uuidv7();
        assertEntityIdentities(obj);
        obj.createdAt = obj.createdAt ?? now;
        obj.updatedAt = now;
        obj.serverVersion = obj.serverVersion ?? 0;
        obj.localRevision = (obj.localRevision ?? 0) + 1;
        obj.syncStatus = obj.syncStatus ?? 'pending';
        obj.deletedAt = obj.deletedAt ?? null;
        obj.deletedBy = obj.deletedBy ?? null;
      });
      table.hook('updating', (mods: any, _primKey, obj: any) => {
        const now = Date.now();
        assertEntityIdentities({ ...obj, ...mods });
        return {
          ...mods,
          updatedAt: now,
          localRevision: (obj?.localRevision ?? 0) + 1,
          syncStatus: mods?.syncStatus ?? 'pending'
        };
      });
    }

    // Family heraldry hooks
    this.familyHeraldry.hook('creating', (_primKey, obj) => {
      const now = Date.now();
      if (!obj.id) obj.id = uuidv7();
      obj.createdAt = obj.createdAt ?? now;
      obj.updatedAt = now;
      obj.generationStatus = obj.generationStatus ?? 'idle';
    });

    this.syncOutbox.hook('creating', (_primKey, operation) => {
      assertOperationIdentities(operation);
    });
    this.syncOutbox.hook('updating', (mods, _primKey, operation) => {
      assertOperationIdentities({ ...operation, ...mods });
    });
    this.conflictSnapshots.hook('creating', (_primKey, snapshot) => {
      assertOperationIdentities({ operationId: snapshot.operationId, entityId: snapshot.operationId });
    });
    this.conflictSnapshots.hook('updating', (mods, _primKey, snapshot) => {
      const changes = mods as { operationId?: string };
      assertOperationIdentities({
        operationId: changes.operationId ?? snapshot.operationId,
        entityId: changes.operationId ?? snapshot.operationId,
      });
    });
    this.changeLog.hook('creating', (_primKey, entry) => {
      assertEntityIdentities(entry as unknown as Record<string, unknown>);
    });
    this.changeLog.hook('updating', (mods, _primKey, entry) => {
      assertEntityIdentities({ ...entry, ...mods } as Record<string, unknown>);
    });
  }
}

export const db = new Database();