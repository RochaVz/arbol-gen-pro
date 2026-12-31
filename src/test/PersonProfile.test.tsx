import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  db, eventRepository, personRepository, photoRepository, relationshipRepository, treeRepository,
  type Person, type Relationship, type Event, type Photo,
} from '../core/db';
import { PersonProfileContainer } from '../features/person/PersonProfileContainer';
import { uuidv7 } from '../shared/utils/uuid';

vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));

const base = {
  createdAt: 1, updatedAt: 1, serverVersion: 0, localRevision: 0,
  syncStatus: 'pending' as const, deletedAt: null,
};
const treeId = uuidv7();
const personId = uuidv7();
const ownerId = uuidv7();
const person: Person = { ...base, id: personId, treeId, firstName: 'Ana', lifeStatus: 'alive' };

function Profile({
  initialPersons = [person],
  initialRelationships = [],
}: {
  initialPersons?: Person[];
  initialRelationships?: Relationship[];
}) {
  const [persons, setPersons] = useState<Person[]>(initialPersons);
  const [relationships, setRelationships] = useState<Relationship[]>(initialRelationships);
  const [events, setEvents] = useState<Event[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const refresh = async () => {
    setPersons(await personRepository.list());
    setRelationships(await relationshipRepository.list());
    setEvents(await eventRepository.list());
    setPhotos(await photoRepository.list());
  };
  return <PersonProfileContainer personId={personId} persons={persons} relationships={relationships}
    events={events} photos={photos} onSelectPerson={() => {}} onBack={() => {}} onRefresh={refresh} />;
}

beforeEach(async () => {
  await db.transaction('rw', [db.trees, db.persons, db.relationships, db.events, db.photos, db.photoBlobs, db.syncOperations], async () => {
    await Promise.all([db.trees.clear(), db.persons.clear(), db.relationships.clear(), db.events.clear(),
      db.photos.clear(), db.photoBlobs.clear(), db.syncOperations.clear()]);
  });
  await treeRepository.create({ ...base, id: treeId, name: 'Familia', ownerId });
  await personRepository.create(person);
  vi.stubGlobal('URL', Object.assign(class extends URL {}, {
    createObjectURL: vi.fn(() => 'blob:test'),
    revokeObjectURL: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('person profile actions', () => {
  it('edits and persists the expanded personal information', async () => {
    render(<Profile />);
    fireEvent.click(screen.getByRole('button', { name: /Editar ficha/ }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana María' } });
    fireEvent.change(screen.getByLabelText('Segundo nombre (opcional)'), { target: { value: 'Luisa' } });
    fireEvent.change(screen.getByLabelText('Apodo (opcional)'), { target: { value: 'Anita' } });
    fireEvent.change(screen.getByLabelText('Profesión u oficio (opcional)'), { target: { value: 'Maestra' } });
    fireEvent.change(screen.getByLabelText('Cualidad principal (opcional)'), { target: { value: 'Siempre alegre' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Ana María Luisa' })).toBeTruthy());
    const updated = await personRepository.getById(personId);
    expect(updated).toMatchObject({
      firstName: 'Ana María',
      secondName: 'Luisa',
      nickname: 'Anita',
      occupation: 'Maestra',
      characteristics: 'Siempre alegre',
    });
  });

  it.each([
    [/Agregar papá o mamá/, 'parent', true],
    [/Agregar esposo\(a\) o pareja/, 'spouse', false],
    [/Agregar hijo o hija/, 'parent', false],
    [/Agregar hermano o hermana/, 'sibling', false],
  ])('persists %s and its relationship', async (button, type, relativeIsSource) => {
    render(<Profile />);
    fireEvent.click(screen.getByRole('button', { name: button }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Luis' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(screen.getAllByText(/Luis/).length).toBeGreaterThan(0));
    const relative = (await personRepository.list()).find((p) => p.firstName === 'Luis');
    expect(relative).toBeDefined();
    const [relationship] = await relationshipRepository.list();
    expect(relationship).toMatchObject({
      type, person1Id: relativeIsSource ? relative?.id : person.id,
      person2Id: relativeIsSource ? person.id : relative?.id,
    });
    const createdPerson = (await db.syncOperations.toArray()).find((op) =>
      op.entityType === 'person' && op.entityId === relative?.id);
    const createdRelationship = (await db.syncOperations.toArray()).find((op) =>
      op.entityType === 'relationship' && op.entityId === relationship.id);
    expect(createdRelationship?.dependsOn).toContain(createdPerson?.operationId);
  });

  it('links an existing person without creating a duplicate person record', async () => {
    const existingRelative: Person = {
      ...base,
      id: uuidv7(),
      treeId,
      firstName: 'Luis',
      secondName: 'Miguel',
      lastName: 'Ríos',
      birthDate: { year: 1972 },
      lifeStatus: 'alive',
    };
    const otherTreeRelative: Person = {
      ...existingRelative,
      id: uuidv7(),
      treeId: uuidv7(),
      firstName: 'Luis',
      secondName: 'Otro',
    };
    await personRepository.create(existingRelative);
    render(<Profile initialPersons={[person, existingRelative, otherTreeRelative]} />);

    fireEvent.click(screen.getByRole('button', { name: /Agregar papá o mamá/ }));
    fireEvent.click(screen.getByRole('button', { name: /Vincular familiar existente/ }));
    expect(screen.queryByRole('button', { name: /Luis Otro/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Luis Miguel Ríos/ }));

    expect(await relationshipRepository.list()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar' }));

    await waitFor(async () => expect(await relationshipRepository.list()).toHaveLength(1));
    expect(await personRepository.list()).toHaveLength(2);
    expect(await relationshipRepository.list()).toMatchObject([
      { type: 'parent', person1Id: existingRelative.id, person2Id: person.id },
    ]);

    const [relationship] = await relationshipRepository.list();
    const relationshipOperation = (await db.syncOperations.toArray()).find((operation) =>
      operation.entityType === 'relationship' && operation.entityId === relationship.id);
    const relativeCreate = (await db.syncOperations.toArray()).find((operation) =>
      operation.entityType === 'person' && operation.entityId === existingRelative.id);
    expect(relationshipOperation?.dependsOn).toContain(relativeCreate?.operationId);
  });

  it('links an existing sibling without creating another person', async () => {
    const existingSibling: Person = {
      ...base,
      id: uuidv7(),
      treeId,
      firstName: 'Luis',
      lifeStatus: 'alive',
    };
    await personRepository.create(existingSibling);
    render(<Profile initialPersons={[person, existingSibling]} />);

    fireEvent.click(screen.getByRole('button', { name: /Agregar hermano o hermana/ }));
    fireEvent.click(screen.getByRole('button', { name: /Vincular familiar existente/ }));
    fireEvent.click(screen.getByRole('button', { name: /Luis/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Seleccionar' }));

    await waitFor(async () => expect(await relationshipRepository.list()).toHaveLength(1));
    expect(await personRepository.list()).toHaveLength(2);
    expect(await relationshipRepository.list()).toMatchObject([
      { type: 'sibling', person1Id: person.id, person2Id: existingSibling.id },
    ]);
  });

  it('links an existing aunt or uncle to the selected parent', async () => {
    const parent: Person = { ...base, id: uuidv7(), treeId, firstName: 'Rosa', lifeStatus: 'alive' };
    const uncle: Person = { ...base, id: uuidv7(), treeId, firstName: 'Carlos', lifeStatus: 'alive' };
    const parentRelation: Relationship = {
      ...base, id: uuidv7(), treeId, person1Id: parent.id, person2Id: person.id, type: 'parent',
    };
    await personRepository.create(parent);
    await personRepository.create(uncle);
    await relationshipRepository.create(parentRelation);
    render(<Profile
      initialPersons={[person, parent, uncle]}
      initialRelationships={[parentRelation]}
    />);

    fireEvent.click(screen.getByRole('button', { name: /Vincular tío o tía existente/ }));
    fireEvent.change(screen.getByLabelText('Familiar de referencia'), { target: { value: parent.id } });
    fireEvent.change(screen.getByLabelText('Familiar existente'), { target: { value: uncle.id } });
    fireEvent.click(screen.getByRole('button', { name: 'Vincular familiar' }));

    await waitFor(async () => expect(await relationshipRepository.list()).toHaveLength(2));
    expect(await relationshipRepository.list()).toContainEqual(expect.objectContaining({
      type: 'sibling',
      person1Id: parent.id,
      person2Id: uncle.id,
    }));
  });

  it('links an existing cousin as a child of the selected aunt or uncle', async () => {
    const parent: Person = { ...base, id: uuidv7(), treeId, firstName: 'Rosa', lifeStatus: 'alive' };
    const aunt: Person = { ...base, id: uuidv7(), treeId, firstName: 'Elena', lifeStatus: 'alive' };
    const cousin: Person = { ...base, id: uuidv7(), treeId, firstName: 'Mateo', lifeStatus: 'alive' };
    const parentRelation: Relationship = {
      ...base, id: uuidv7(), treeId, person1Id: parent.id, person2Id: person.id, type: 'parent',
    };
    const auntRelation: Relationship = {
      ...base, id: uuidv7(), treeId, person1Id: parent.id, person2Id: aunt.id, type: 'sibling',
    };
    await personRepository.create(parent);
    await personRepository.create(aunt);
    await personRepository.create(cousin);
    await relationshipRepository.create(parentRelation);
    await relationshipRepository.create(auntRelation);
    render(<Profile
      initialPersons={[person, parent, aunt, cousin]}
      initialRelationships={[parentRelation, auntRelation]}
    />);

    fireEvent.click(screen.getByRole('button', { name: /Vincular primo o prima existente/ }));
    fireEvent.change(screen.getByLabelText('Familiar de referencia'), { target: { value: aunt.id } });
    fireEvent.change(screen.getByLabelText('Familiar existente'), { target: { value: cousin.id } });
    fireEvent.click(screen.getByRole('button', { name: 'Vincular familiar' }));

    await waitFor(async () => expect(await relationshipRepository.list()).toHaveLength(3));
    expect(await relationshipRepository.list()).toContainEqual(expect.objectContaining({
      type: 'parent',
      person1Id: aunt.id,
      person2Id: cousin.id,
    }));
  });

  it('rolls back the new person when the relationship cannot be saved', async () => {
    vi.spyOn(relationshipRepository, 'create').mockRejectedValue(new Error('save failed'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Profile />);
    fireEvent.click(screen.getByRole('button', { name: /Agregar papá o mamá/ }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Luis' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect((await screen.findByRole('alert')).textContent).toContain('No se pudo guardar');
    expect(await personRepository.list()).toHaveLength(1);
  });

  it('persists an event and photo for the selected person', async () => {
    render(<Profile />);
    fireEvent.click(screen.getByRole('button', { name: /Guardar fecha o recuerdo/ }));
    fireEvent.change(screen.getByLabelText('Título del evento'), { target: { value: 'Reunión' } });
    fireEvent.change(screen.getByLabelText('Fecha (opcional)'), { target: { value: '2026-03-15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByText(/Reunión/);
    expect((await eventRepository.list())[0]).toMatchObject({
      personId, title: 'Reunión', date: { year: 2026, month: 3, day: 15 },
    });

    fireEvent.change(screen.getByLabelText('Seleccionar foto'), {
      target: { files: [new File(['image'], 'photo.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(screen.getByAltText('Fotografía de Ana')).toBeTruthy());
    const [photo] = await photoRepository.list();
    expect(photo.personId).toBe(personId);
    expect(await db.photoBlobs.where('photoId').equals(photo.id).count()).toBe(3);
  });
});
