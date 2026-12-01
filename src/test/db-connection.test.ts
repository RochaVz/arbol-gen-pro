import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { db } from '../core/db';
import { personRepository, relationshipRepository, treeRepository } from '../core/db';
import { uuidv7 } from '../shared/utils/uuid';

describe('Database Connection', () => {
  beforeEach(async () => {
    if (!db.isOpen()) await db.open();
    await db.transaction('rw', [db.trees, db.persons, db.relationships, db.events, db.photos, db.photoBlobs, db.syncOperations], async () => {
      await Promise.all([db.trees.clear(), db.persons.clear(), db.relationships.clear(), db.events.clear(), db.photos.clear(), db.photoBlobs.clear(), db.syncOperations.clear()]);
    });
  });

  afterEach(async () => {
    if (db.isOpen()) await db.close();
  });

  it('should open database successfully', async () => {
    const isOpen = db.isOpen();
    expect(isOpen).toBe(true);
  });

  it('should have required stores', async () => {
    expect(db.trees).toBeDefined();
    expect(db.persons).toBeDefined();
    expect(db.relationships).toBeDefined();
  });

  it('should create a tree via repository', async () => {
    const treeId = uuidv7();
    const now = Date.now();
    const result = await treeRepository.create({
      id: treeId,
      name: 'Test Tree',
      ownerId: uuidv7(),
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });
    expect(result).toBeDefined();
    expect(result.entity.id).toBe(treeId);
    expect(result.entity.name).toBe('Test Tree');
  });

  it('should create a person via repository', async () => {
    const treeId = uuidv7();
    await treeRepository.create({
      id: treeId,
      name: 'Test Tree',
      ownerId: uuidv7(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const personId = uuidv7();
    const now = Date.now();
    const result = await personRepository.create({
      id: personId,
      treeId,
      firstName: 'Test',
      lifeStatus: 'alive',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });
    expect(result).toBeDefined();
    expect(result.entity.id).toBe(personId);
    expect(result.entity.firstName).toBe('Test');
  });

  it('should list persons', async () => {
    const treeId = uuidv7();
    await treeRepository.create({
      id: treeId,
      name: 'Test Tree',
      ownerId: uuidv7(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    await personRepository.create({
      id: uuidv7(),
      treeId,
      firstName: 'Person1',
      lifeStatus: 'alive',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });
    await personRepository.create({
      id: uuidv7(),
      treeId,
      firstName: 'Person2',
      lifeStatus: 'alive',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const persons = await personRepository.list();
    expect(persons.length).toBe(2);
  });

  it('should create a relationship', async () => {
    const treeId = uuidv7();
    await treeRepository.create({
      id: treeId,
      name: 'Test Tree',
      ownerId: uuidv7(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const person1Id = uuidv7();
    const person2Id = uuidv7();
    const now = Date.now();
    await personRepository.create({
      id: person1Id,
      treeId,
      firstName: 'Person1',
      lifeStatus: 'alive',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });
    await personRepository.create({
      id: person2Id,
      treeId,
      firstName: 'Person2',
      lifeStatus: 'alive',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const result = await relationshipRepository.create({
      id: uuidv7(),
      treeId,
      person1Id,
      person2Id,
      type: 'parent',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });
    expect(result).toBeDefined();
    expect(result.entity.type).toBe('parent');
  });
});