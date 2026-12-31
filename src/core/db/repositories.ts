import { db } from './database';
import { writeLocal } from './operations';
import type { BaseEntity, Person, Relationship, Event, Photo, Tree, TreeMembership, TreeInvitation } from './schema';
import type { SyncOperation } from './schema';
import {
  validatePerson,
  validateRelationshipCandidate,
  validateEvent,
  validateTree,
} from '../../shared/utils/validation';
import { searchPersons } from '../../shared/utils/search';
import { softDeletePerson, softDeleteTree } from './cascade';
import { getCurrentUserId } from '../supabase/client';

export interface Repository<T extends BaseEntity> {
  getById(id: string, includeDeleted?: boolean): Promise<T | undefined>;
  list(includeDeleted?: boolean): Promise<T[]>;
  create(entity: T): Promise<{ entity: T; operation: SyncOperation }>;
  update(id: string, changes: Partial<T>): Promise<{ entity: T; operation: SyncOperation } | undefined>;
  delete(id: string, deletedBy?: string): Promise<{ entity: T; operation: SyncOperation } | undefined>;
  get(id: string, includeDeleted?: boolean): Promise<T | undefined>;
  find(id: string, includeDeleted?: boolean): Promise<T | undefined>;
  findAll(includeDeleted?: boolean): Promise<T[]>;
  save(entity: T): Promise<{ entity: T; operation: SyncOperation }>;
  remove(id: string, deletedBy?: string): Promise<{ entity: T; operation: SyncOperation } | undefined>;
}

function notDeleted<T extends BaseEntity>(e: T): boolean {
  return e.deletedAt === null || e.deletedAt === undefined;
}

class BaseRepository<T extends BaseEntity> implements Repository<T> {
  protected table: any;
  protected entityType: SyncOperation['entityType'];
  constructor(table: any, entityType: SyncOperation['entityType']) {
    this.table = table;
    this.entityType = entityType;
  }
  async getById(id: string, includeDeleted = false): Promise<T | undefined> {
    const entity = await this.table.get(id);
    return entity && (includeDeleted || notDeleted(entity)) ? entity : undefined;
  }
  async get(id: string, includeDeleted = false): Promise<T | undefined> { return this.getById(id, includeDeleted); }
  async find(id: string, includeDeleted = false): Promise<T | undefined> { return this.getById(id, includeDeleted); }
  async list(includeDeleted = false): Promise<T[]> {
    const all = await this.table.toArray();
    return includeDeleted ? all : all.filter(notDeleted);
  }
  async findAll(includeDeleted = false): Promise<T[]> { return this.list(includeDeleted); }
  async create(entity: T): Promise<{ entity: T; operation: SyncOperation }> {
    return writeLocal(this.table, entity, { entityType: this.entityType, operationType: 'create' });
  }
  async save(entity: T): Promise<{ entity: T; operation: SyncOperation }> {
    const existing = await this.table.get(entity.id);
    if (existing) return this.update(entity.id, entity) as any;
    return this.create(entity);
  }
  async update(id: string, changes: Partial<T>): Promise<{ entity: T; operation: SyncOperation } | undefined> {
    const existing = await this.table.get(id);
    if (!existing || !notDeleted(existing)) return undefined;
    const merged = { ...existing, ...changes, id };
    return writeLocal(this.table, merged, { entityType: this.entityType, operationType: 'update' });
  }
  async delete(id: string, deletedBy?: string): Promise<{ entity: T; operation: SyncOperation } | undefined> {
    const existing = await this.getById(id);
    if (!existing) return undefined;
    const tombstoned = {
      ...existing,
      deletedAt: Date.now(),
      deletedBy: deletedBy ?? await getCurrentUserId(),
    };
    return writeLocal(this.table, tombstoned, { entityType: this.entityType, operationType: 'delete' });
  }
  async remove(id: string, deletedBy?: string) { return this.delete(id, deletedBy); }
}

export class PersonRepository extends BaseRepository<Person> {
  constructor(table: any = db.persons) { super(table, 'person'); }
  async search(criteria: any): Promise<Person[]> {
    const all = await this.list();
    return searchPersons(all, criteria);
  }
  async create(entity: Person) {
    const v = validatePerson(entity);
    if (!v.ok) throw new Error(v.error as string);
    return super.create(entity);
  }
  async update(id: string, changes: Partial<Person>) {
    if (changes && Object.keys(changes).length) {
      const existing = await this.getById(id);
      const merged = { ...(existing ?? {}), ...changes } as Person;
      const v = validatePerson(merged);
      if (!v.ok) throw new Error(v.error as string);
    }
    return super.update(id, changes);
  }
  async delete(id: string, deletedBy?: string) {
    const existing = await this.getById(id);
    if (!existing) return undefined;
    return softDeletePerson(id, deletedBy ?? await getCurrentUserId());
  }
}

export class RelationshipRepository extends BaseRepository<Relationship> {
  constructor(table: any = db.relationships) { super(table, 'relationship'); }
  async create(entity: Relationship, existingEdges?: { from: string; to: string }[]) {
    const treeRelationships = (await this.list()).filter((relation) => relation.treeId === entity.treeId);
    const v = validateRelationshipCandidate(entity, treeRelationships, undefined, existingEdges);
    if (!v.ok) throw new Error(v.error as string);
    return super.create(entity);
  }
  async update(id: string, changes: Partial<Relationship>, existingEdges?: { from: string; to: string }[]) {
    const existing = await this.getById(id);
    const merged = { ...(existing ?? {}), ...changes } as Relationship;
    const treeRelationships = (await this.list()).filter((relation) => relation.treeId === merged.treeId);
    const otherRelationships = treeRelationships.filter((relation) => relation.id !== id);
    const v = validateRelationshipCandidate(merged, otherRelationships, undefined, existingEdges);
    if (!v.ok) throw new Error(v.error as string);
    return super.update(id, changes);
  }
}

export class EventRepository extends BaseRepository<Event> {
  constructor(table: any = db.events) { super(table, 'event'); }
  async create(entity: Event) {
    const v = validateEvent(entity);
    if (!v.ok) throw new Error(v.error as string);
    return super.create(entity);
  }
  async update(id: string, changes: Partial<Event>) {
    const existing = await this.getById(id);
    const merged = { ...(existing ?? {}), ...changes } as Event;
    const v = validateEvent(merged);
    if (!v.ok) throw new Error(v.error as string);
    return super.update(id, changes);
  }
}

export class PhotoRepository extends BaseRepository<Photo> {
  constructor(table: any = db.photos) { super(table, 'photo'); }
}

export class TreeRepository extends BaseRepository<Tree> {
  constructor(table: any = db.trees) { super(table, 'tree'); }
  async create(entity: Tree) {
    const v = validateTree(entity);
    if (!v.ok) throw new Error(v.error as string);
    return super.create(entity);
  }
  async update(id: string, changes: Partial<Tree>) {
    const existing = await this.getById(id);
    const merged = { ...(existing ?? {}), ...changes } as Tree;
    const v = validateTree(merged);
    if (!v.ok) throw new Error(v.error as string);
    return super.update(id, changes);
  }
  async delete(id: string, deletedBy?: string) {
    const existing = await this.getById(id);
    if (!existing) return undefined;
    return softDeleteTree(id, deletedBy ?? await getCurrentUserId());
  }
}

export class TreeMembershipRepository extends BaseRepository<TreeMembership> {
  constructor(table: any = db.treeMemberships) { super(table, 'treeMembership'); }
}

export class TreeInvitationRepository extends BaseRepository<TreeInvitation> {
  constructor(table: any = db.treeInvitations) { super(table, 'treeInvitation'); }
}

export const personRepository = new PersonRepository();
export const relationshipRepository = new RelationshipRepository();
export const eventRepository = new EventRepository();
export const photoRepository = new PhotoRepository();
export const treeRepository = new TreeRepository();
export const treeMembershipRepository = new TreeMembershipRepository();
export const treeInvitationRepository = new TreeInvitationRepository();
export default {
  PersonRepository, RelationshipRepository, EventRepository, PhotoRepository,
  TreeRepository, TreeMembershipRepository, TreeInvitationRepository,
  personRepository, relationshipRepository, eventRepository, photoRepository,
  treeRepository, treeMembershipRepository, treeInvitationRepository
};
