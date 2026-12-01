import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { db } from '../core/db';
import { eventRepository, treeRepository, personRepository } from '../core/db';
import { uuidv7 } from '../shared/utils/uuid';

describe('Event Repository', () => {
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

  it('should create an event', async () => {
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
    const result = await eventRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      type: 'birth',
      title: 'Nacimiento',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      date: { year: 1990, month: 5, day: 15 },
    });
    expect(result).toBeDefined();
    expect(result.entity.type).toBe('birth');
    expect(result.entity.title).toBe('Nacimiento');
    expect(result.entity.date).toEqual({ year: 1990, month: 5, day: 15 });
  });

  it('should list events', async () => {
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
    await eventRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      type: 'event',
      title: 'Evento 1',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      date: { year: 2020, month: 1, day: 1 },
    });
    await eventRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      type: 'event',
      title: 'Evento 2',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      date: { year: 2021, month: 6, day: 15 },
    });

    const events = await eventRepository.list();
    expect(events.length).toBe(2);
  });

  it('should retrieve an event by ID', async () => {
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
    const created = await eventRepository.create({
      id: uuidv7(),
      treeId,
      personId,
      type: 'death',
      title: 'Fallecimiento',
      createdAt: now,
      updatedAt: now,
      serverVersion: 0,
      localRevision: 0,
      syncStatus: 'pending',
      deletedAt: null,
      date: { year: 2020, month: 12, day: 25 },
    });

    const retrieved = await eventRepository.getById(created.entity.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.type).toBe('death');
    expect(retrieved?.title).toBe('Fallecimiento');
    expect(retrieved?.date).toEqual({ year: 2020, month: 12, day: 25 });
  });
});