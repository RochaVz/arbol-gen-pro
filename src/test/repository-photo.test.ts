import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { db } from '../core/db';
import { photoRepository, treeRepository, personRepository } from '../core/db';
import { uuidv7 } from '../shared/utils/uuid';

describe('Photo Repository', () => {
  beforeEach(async () => {
    if (!db.isOpen()) await db.open();
    await db.transaction('rw', [db.trees, db.persons, db.relationships, db.events, db.photos, db.photoBlobs, db.syncOperations], async () => {
      await Promise.all([db.trees.clear(), db.persons.clear(), db.relationships.clear(), db.events.clear(),
        db.photos.clear(), db.photoBlobs.clear(), db.syncOperations.clear()]);
    });
  });

  afterEach(async () => {
    if (db.isOpen()) await db.close();
  });

  it('should open database successfully', async () => {
    const isOpen = db.isOpen();
    expect(isOpen).toBe(true);
  });

  it('should create a photo', async () => {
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
    await personRepository.create({
      id: personId,
      treeId,
      firstName: 'Test',
      lifeStatus: 'alive',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const now = Date.now();
    const result = await photoRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      url: 'test-url.jpg',
    });
    expect(result).toBeDefined();
    expect(result.entity.url).toBe('test-url.jpg');
  });

  it('should list photos', async () => {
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
    await personRepository.create({
      id: personId,
      treeId,
      firstName: 'Test',
      lifeStatus: 'alive',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const now = Date.now();
    await photoRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      url: 'test-url-1.jpg',
    });
    await photoRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      url: 'test-url-2.jpg',
    });

    const photos = await photoRepository.list();
    expect(photos.length).toBe(2);
  });

  it('should retrieve a photo by ID', async () => {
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
    await personRepository.create({
      id: personId,
      treeId,
      firstName: 'Test',
      lifeStatus: 'alive',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
    });

    const now = Date.now();
    const created = await photoRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      url: 'test-url.jpg',
    });

    const retrieved = await photoRepository.getById(created.entity.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.url).toBe('test-url.jpg');
  });
});