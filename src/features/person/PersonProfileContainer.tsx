import { useEffect, useMemo, useRef, useState } from 'react';
import {
  db, eventRepository, personRepository, relationshipRepository, unconfirmedCreateOperations, uuidv7,
  type BaseEntity, type Event, type Person, type Photo, type Relationship,
} from '../../core/db';
import { getPhotoBlobs, savePhotoLocally } from '../photo/services/photoStorage';
import { childrenOf, parentsOf, spousesOf } from '../tree/utils/treeLayout';
import { partialDateToString } from '../../shared/utils/date';
import { ButtonV2 as Button, InputV2 as Input } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/Modal';
import { AddFamilyMemberModal } from '../../shared/components/AddFamilyMemberModal';
import { PersonProfilePage } from './PersonProfilePage';
import { deriveKinships } from '../relationship/services/kinship';
import { isDuplicateRelationship } from '../../shared/utils/validation';

type Action = 'parent' | 'partner' | 'child' | 'sibling' | 'event' | 'edit';
type ExtendedAction = 'uncle' | 'cousin';
const actionTitles: Record<Action, string> = {
  parent: 'Agregar padre o madre',
  partner: 'Agregar pareja',
  child: 'Agregar hijo o hija',
  sibling: 'Agregar hermano o hermana',
  event: 'Agregar evento',
  edit: 'Editar información familiar',
};

interface Props {
  personId: string;
  persons: Person[];
  relationships: Relationship[];
  events: Event[];
  photos: Photo[];
  onSelectPerson: (id: string) => void;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}

function newEntity(): BaseEntity {
  const now = Date.now();
  return {
    id: uuidv7(), createdAt: now, updatedAt: now, serverVersion: 0,
    localRevision: 0, syncStatus: 'pending', deletedAt: null,
  };
}

export function PersonProfileContainer({
  personId, persons, relationships, events, photos, onSelectPerson, onBack, onRefresh,
}: Props) {
  const person = persons.find((p) => p.id === personId);
  const [action, setAction] = useState<Action | null>(null);
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [occupation, setOccupation] = useState('');
  const [characteristics, setCharacteristics] = useState('');
  const [hobbies, setHobbies] = useState('');
  const [biography, setBiography] = useState('');
  const [notes, setNotes] = useState('');
  const [lifeStatus, setLifeStatus] = useState<Person['lifeStatus']>('unknown');
  const [birthDate, setBirthDate] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [existingPersonPickerOpen, setExistingPersonPickerOpen] = useState(false);
  const [extendedAction, setExtendedAction] = useState<ExtendedAction | null>(null);
  const [extendedAnchorId, setExtendedAnchorId] = useState('');
  const [extendedRelativeId, setExtendedRelativeId] = useState('');
  const [extendedError, setExtendedError] = useState('');
  const [gallery, setGallery] = useState<Array<{ id: string; url: string }>>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const personPhotos = useMemo(
    () => photos.filter((photo) => photo.personId === personId && !photo.deletedAt)
      .sort((a, b) => b.createdAt - a.createdAt),
    [photos, personId]
  );

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    async function loadPhotos() {
      try {
        const items: Array<{ id: string; url: string }> = [];
        for (const photo of personPhotos) {
          const blobs = await getPhotoBlobs(photo.id);
          if (cancelled) return;
          const blob = blobs.find((b) => b.kind === 'thumbnail') ?? blobs[0];
          const url = blob?.blob ? URL.createObjectURL(blob.blob) : photo.thumbnailUrl ?? photo.url;
          if (url) {
            if (blob?.blob) urls.push(url);
            items.push({ id: photo.id, url });
          }
        }
        if (!cancelled) setGallery(items);
      } catch (cause) {
        console.error('[PersonProfile] Error al cargar fotos', cause);
        if (!cancelled) setError('No se pudieron cargar las fotos.');
      }
    }
    void loadPhotos();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [personPhotos]);

  const peopleByIds = (ids: string[]) =>
    ids.map((id) => persons.find((p) => p.id === id)).filter((p): p is Person => !!p);
  const currentPersonId = person?.id;
  const derivedKinships = useMemo(
    () => currentPersonId ? deriveKinships(currentPersonId, relationships) : [],
    [currentPersonId, relationships]
  );
  const extendedAnchors = useMemo(() => {
    if (!person || !extendedAction) return [];
    const eligibleIds = extendedAction === 'uncle'
      ? parentsOf(person.id, relationships)
      : derivedKinships.filter(({ label }) => label === 'tío/tía').map(({ personId: id }) => id);
    return persons.filter((candidate) =>
      eligibleIds.includes(candidate.id)
      && candidate.treeId === person.treeId
      && !candidate.deletedAt
    );
  }, [derivedKinships, extendedAction, person, persons, relationships]);
  const extendedRelatives = useMemo(() => {
    if (!person || !extendedAction || !extendedAnchorId) return [];
    const anchor = extendedAnchors.find((candidate) => candidate.id === extendedAnchorId);
    if (!anchor) return [];
    const relationshipType = extendedAction === 'uncle' ? 'sibling' : 'parent';
    const candidateRelation = (candidateId: string): Partial<Relationship> => ({
      treeId: person.treeId,
      person1Id: anchor.id,
      person2Id: candidateId,
      type: relationshipType,
    });
    return persons.filter((candidate) =>
      candidate.id !== person.id
      && candidate.id !== anchor.id
      && candidate.treeId === person.treeId
      && !candidate.deletedAt
      && !isDuplicateRelationship(candidateRelation(candidate.id), relationships)
    );
  }, [extendedAction, extendedAnchorId, extendedAnchors, person, persons, relationships]);
  const linkablePersons = useMemo(() => {
    if (!person || (action !== 'parent' && action !== 'child' && action !== 'partner' && action !== 'sibling')) return [];
    return persons.filter((candidate) =>
      candidate.treeId === person.treeId
      && !candidate.deletedAt
      && candidate.id !== person.id
      && !isDuplicateRelationship({
        treeId: person.treeId,
        person1Id: action === 'parent' ? candidate.id : person.id,
        person2Id: action === 'parent' ? person.id : candidate.id,
        type: action === 'partner' ? 'spouse' : action === 'sibling' ? 'sibling' : 'parent',
      }, relationships)
    );
  }, [action, person, persons, relationships]);

  const openAction = (next: Action) => {
    setError('');
    setExistingPersonPickerOpen(false);
    if (next === 'edit' && person) {
      setFirstName(person.firstName);
      setSecondName(person.secondName ?? '');
      setLastName(person.lastName ?? '');
      setNickname(person.nickname ?? '');
      setOccupation(person.occupation ?? '');
      setCharacteristics(person.characteristics ?? '');
      setHobbies(person.hobbies ?? '');
      setBiography(person.biography ?? '');
      setNotes(person.notes ?? '');
      setLifeStatus(person.lifeStatus);
      setBirthDate(person.birthDate?.day
        ? `${person.birthDate.year}-${String(person.birthDate.month ?? 1).padStart(2, '0')}-${String(person.birthDate.day).padStart(2, '0')}`
        : '');
      setDeathDate(person.deathDate?.day
        ? `${person.deathDate.year}-${String(person.deathDate.month ?? 1).padStart(2, '0')}-${String(person.deathDate.day).padStart(2, '0')}`
        : '');
    } else {
      setFirstName('');
      setSecondName('');
      setLastName('');
      setNickname('');
    }
    setEventTitle('');
    setEventDate('');
    setAction(next);
  };

  const linkExistingRelative = async (selected: Person) => {
    if (
      !person || busy
      || (action !== 'parent' && action !== 'child' && action !== 'partner' && action !== 'sibling')
    ) return;
    setError('');
    setBusy(true);
    try {
      const relative = await personRepository.getById(selected.id);
      if (!relative || relative.treeId !== person.treeId) {
        setError('La persona ya no está disponible en este árbol.');
        return;
      }
      const relationship: Relationship = {
        ...newEntity(),
        treeId: person.treeId,
        person1Id: action === 'parent' ? relative.id : person.id,
        person2Id: action === 'parent' ? person.id : relative.id,
        type: action === 'partner' ? 'spouse' : action === 'sibling' ? 'sibling' : 'parent',
      };
      await db.transaction('rw', [db.relationships, db.syncOperations, db.changeLog], async () => {
        const dependencies = await unconfirmedCreateOperations([
          { entityType: 'tree', entityId: person.treeId },
          { entityType: 'person', entityId: person.id },
          { entityType: 'person', entityId: relative.id },
        ]);
        const saved = await relationshipRepository.create(relationship);
        await db.syncOperations.update(saved.operation.operationId, { dependsOn: dependencies });
      });
      setExistingPersonPickerOpen(false);
      setAction(null);
      await onRefresh();
    } catch (cause) {
      console.error('[PersonProfile] Error al vincular familiar existente', cause);
      setError('No se pudo vincular. Comprueba que no exista ya esa relación.');
    } finally {
      setBusy(false);
    }
  };

  const openExtendedAction = (next: ExtendedAction) => {
    setExtendedError('');
    setExtendedAnchorId('');
    setExtendedRelativeId('');
    setExtendedAction(next);
  };

  const linkExtendedRelative = async () => {
    if (!person || !extendedAction || !extendedAnchorId || !extendedRelativeId || busy) return;
    setExtendedError('');
    setBusy(true);
    try {
      const [anchor, relative] = await Promise.all([
        personRepository.getById(extendedAnchorId),
        personRepository.getById(extendedRelativeId),
      ]);
      if (
        !anchor || !relative
        || anchor.treeId !== person.treeId
        || relative.treeId !== person.treeId
        || !extendedAnchors.some((candidate) => candidate.id === anchor.id)
        || !extendedRelatives.some((candidate) => candidate.id === relative.id)
      ) {
        setExtendedError('La selección ya no está disponible en este árbol.');
        return;
      }
      const relationship: Relationship = {
        ...newEntity(),
        treeId: person.treeId,
        person1Id: anchor.id,
        person2Id: relative.id,
        type: extendedAction === 'uncle' ? 'sibling' : 'parent',
      };
      await db.transaction('rw', [db.relationships, db.syncOperations, db.changeLog], async () => {
        const dependencies = await unconfirmedCreateOperations([
          { entityType: 'tree', entityId: person.treeId },
          { entityType: 'person', entityId: anchor.id },
          { entityType: 'person', entityId: relative.id },
        ]);
        const saved = await relationshipRepository.create(relationship);
        await db.syncOperations.update(saved.operation.operationId, { dependsOn: dependencies });
      });
      setExtendedAction(null);
      await onRefresh();
    } catch (cause) {
      console.error('[PersonProfile] Error al vincular familiar extendido', cause);
      setExtendedError('No se pudo vincular. Comprueba que no exista ya esa relación.');
    } finally {
      setBusy(false);
    }
  };

  const saveAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!person || !action || busy) return;
    setError('');
    const isRelationshipAction = action === 'parent' || action === 'child' || action === 'partner' || action === 'sibling';
    if (action === 'event' ? !eventTitle.trim() : ((action === 'edit' || isRelationshipAction) && !firstName.trim())) {
      setError(action === 'event' ? 'Escribe el título del evento.' : 'Escribe el nombre.');
      return;
    }
    setBusy(true);
    try {
      if (action === 'edit') {
        const parseDate = (value: string) => {
          if (!value) return undefined;
          const [year, month, day] = value.split('-').map(Number);
          return { year, month, day };
        };
        const nextBirthDate = parseDate(birthDate);
        const nextDeathDate = parseDate(deathDate);
        if (nextBirthDate && nextDeathDate &&
          (nextDeathDate.year < nextBirthDate.year ||
            (nextDeathDate.year === nextBirthDate.year &&
              ((nextDeathDate.month ?? 0) < (nextBirthDate.month ?? 0))))) {
          setError('La fecha de fallecimiento no puede ser anterior al nacimiento.');
          setBusy(false);
          return;
        }
        await personRepository.update(person.id, {
          firstName: firstName.trim(),
          secondName: secondName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          nickname: nickname.trim() || undefined,
          occupation: occupation.trim() || undefined,
          characteristics: characteristics.trim() || undefined,
          hobbies: hobbies.trim() || undefined,
          biography: biography.trim() || undefined,
          notes: notes.trim() || undefined,
          lifeStatus,
          birthDate: nextBirthDate,
          deathDate: nextDeathDate,
        });
      } else if (action === 'event') {
        const [year, month, day] = eventDate.split('-').map(Number);
        await db.transaction('rw', [db.events, db.syncOperations, db.changeLog], async () => {
          const dependsOn = await unconfirmedCreateOperations([
            { entityType: 'tree', entityId: person.treeId },
            { entityType: 'person', entityId: person.id },
          ]);
          const saved = await eventRepository.create({
            ...newEntity(), treeId: person.treeId, personId: person.id,
            type: 'event', title: eventTitle.trim(),
            date: eventDate ? { year, month, day } : undefined,
          });
          await db.syncOperations.update(saved.operation.operationId, { dependsOn });
        });
      } else {
        const relative: Person = {
          ...newEntity(), treeId: person.treeId, firstName: firstName.trim(),
          lastName: lastName.trim() || undefined, lifeStatus: 'unknown',
        };
        const relationship: Relationship = {
          ...newEntity(), treeId: person.treeId,
          person1Id: action === 'parent' ? relative.id : person.id,
          person2Id: action === 'parent' ? person.id : relative.id,
          type: action === 'partner' ? 'spouse' : action === 'sibling' ? 'sibling' : 'parent',
        };
        await db.transaction('rw', [db.persons, db.relationships, db.syncOperations, db.changeLog], async () => {
          const treeDependencies = await unconfirmedCreateOperations([
            { entityType: 'tree', entityId: person.treeId },
          ]);
          const existingPersonDependencies = await unconfirmedCreateOperations([
            { entityType: 'person', entityId: person.id },
          ]);
          const savedPerson = await personRepository.create(relative);
          await db.syncOperations.update(savedPerson.operation.operationId, { dependsOn: treeDependencies });
          const savedRelationship = await relationshipRepository.create(relationship);
          await db.syncOperations.update(savedRelationship.operation.operationId, {
            dependsOn: [...treeDependencies, ...existingPersonDependencies, savedPerson.operation.operationId],
          });
        });
      }
      setAction(null);
      await onRefresh();
    } catch (cause) {
      console.error('[PersonProfile] Error al guardar', cause);
      setError('No se pudo guardar. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const addPhoto = async (file?: File) => {
    if (!file || !person || busy) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen.');
      return;
    }
    setBusy(true);
    try {
      await savePhotoLocally({ file, treeId: person.treeId, personId: person.id });
      await onRefresh();
    } catch (cause) {
      console.error('[PersonProfile] Error al guardar foto', cause);
      setError('No se pudo guardar la foto. Comprueba el archivo y el espacio disponible.');
    } finally {
      setBusy(false);
    }
  };

  if (!person) {
    return <div role="alert">No se encontró la persona. <button onClick={onBack}>Volver al árbol</button></div>;
  }

  return (
    <>
      {error && !action && <p role="alert" className="text-red-700 p-4">{error}</p>}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        aria-label="Seleccionar foto"
        className="hidden"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          void addPhoto(file);
        }}
      />
      <PersonProfilePage
        personId={person.id}
        firstName={person.firstName}
        secondName={person.secondName}
        lastName={person.lastName}
        nickname={person.nickname}
        occupation={person.occupation}
        characteristics={person.characteristics}
        hobbies={person.hobbies}
        biography={person.biography}
        notes={person.notes}
        birthDate={partialDateToString(person.birthDate)}
        deathDate={partialDateToString(person.deathDate)}
        lifeStatus={person.lifeStatus === 'alive' ? 'living' : person.lifeStatus}
        photoUrl={gallery[0]?.url}
        gallery={gallery}
        parents={peopleByIds(parentsOf(person.id, relationships))}
        familyChildren={peopleByIds(childrenOf(person.id, relationships))}
        partners={peopleByIds(spousesOf(person.id, relationships))}
        events={events.filter((event) => event.personId === person.id || event.personIds?.includes(person.id))
          .map((event) => ({ id: event.id, title: event.title || event.type, date: partialDateToString(event.date) }))}
        onSelectPerson={onSelectPerson}
        onBack={onBack}
        onAddPhoto={() => { if (!busy) fileInput.current?.click(); }}
        onAddParent={() => openAction('parent')}
        onAddSibling={() => openAction('sibling')}
        onLinkUncle={() => openExtendedAction('uncle')}
        onLinkCousin={() => openExtendedAction('cousin')}
        onAddChild={() => openAction('child')}
        onAddPartner={() => openAction('partner')}
        onAddEvent={() => openAction('event')}
        onEdit={() => openAction('edit')}
        derivedKinships={derivedKinships}
        derivedPersons={persons}
      />
      <AddFamilyMemberModal
        isOpen={existingPersonPickerOpen}
        onClose={() => setExistingPersonPickerOpen(false)}
        onSelect={(selected) => { void linkExistingRelative(selected); }}
        persons={linkablePersons}
        relationshipType={action === 'partner' ? 'spouse' : action === 'child' ? 'child' : action === 'sibling' ? 'sibling' : 'parent'}
        title="Vincular familiar existente"
      />
      <Modal
        isOpen={extendedAction !== null}
        onClose={() => { if (!busy) setExtendedAction(null); }}
        title={extendedAction === 'uncle' ? 'Vincular tío o tía existente' : 'Vincular primo o prima existente'}
      >
        <div className="space-y-4">
          <p className="text-sm text-fg-secondary">
            {extendedAction === 'uncle'
              ? 'Selecciona a qué padre o madre pertenece como hermano o hermana.'
              : 'Selecciona cuál tío o tía es su padre o madre.'}
          </p>
          <label className="block text-sm font-medium" htmlFor="extended-anchor">
            {extendedAction === 'uncle' ? 'Padre o madre de referencia' : 'Tío o tía de referencia'}
          </label>
          <select
            id="extended-anchor"
            aria-label="Familiar de referencia"
            value={extendedAnchorId}
            onChange={(event) => {
              setExtendedAnchorId(event.target.value);
              setExtendedRelativeId('');
            }}
            className="w-full px-3 py-2 rounded-lg border border-border bg-bg-card"
          >
            <option value="">Selecciona una persona</option>
            {extendedAnchors.map((anchor) => (
              <option key={anchor.id} value={anchor.id}>
                {anchor.firstName} {anchor.lastName ?? ''}
              </option>
            ))}
          </select>
          <label className="block text-sm font-medium" htmlFor="extended-relative">
            Familiar existente
          </label>
          <select
            id="extended-relative"
            aria-label="Familiar existente"
            value={extendedRelativeId}
            onChange={(event) => setExtendedRelativeId(event.target.value)}
            disabled={!extendedAnchorId}
            className="w-full px-3 py-2 rounded-lg border border-border bg-bg-card disabled:opacity-60"
          >
            <option value="">Selecciona una persona</option>
            {extendedRelatives.map((relative) => (
              <option key={relative.id} value={relative.id}>
                {relative.firstName} {relative.lastName ?? ''}
              </option>
            ))}
          </select>
          {extendedError && <p role="alert" className="text-red-700">{extendedError}</p>}
          <Button
            type="button"
            fullWidth
            isLoading={busy}
            disabled={!extendedAnchorId || !extendedRelativeId}
            onClick={() => void linkExtendedRelative()}
          >
            Vincular familiar
          </Button>
        </div>
      </Modal>
      <Modal isOpen={action !== null} onClose={() => { if (!busy) setAction(null); }} title={action ? actionTitles[action] : ''}>
        <form onSubmit={(e) => void saveAction(e)} className="space-y-4">
          {action === 'edit' ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input id="edit-first-name" label="Nombre" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                <Input id="edit-second-name" label="Segundo nombre (opcional)" value={secondName} onChange={(e) => setSecondName(e.target.value)} />
                <Input id="edit-last-name" label="Apellidos" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                <Input id="edit-nickname" label="Apodo (opcional)" value={nickname} onChange={(e) => setNickname(e.target.value)} />
              </div>
              <label className="block text-sm font-medium" htmlFor="edit-life-status">
                Estado de vida
              </label>
              <select
                id="edit-life-status"
                value={lifeStatus}
                onChange={(e) => setLifeStatus(e.target.value as Person['lifeStatus'])}
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg-card"
              >
                <option value="alive">Vivo</option>
                <option value="deceased">Fallecido</option>
                <option value="unknown">Desconocido</option>
              </select>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input id="edit-birth-date" label="Fecha de nacimiento" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                {lifeStatus === 'deceased' && (
                  <Input id="edit-death-date" label="Fecha de fallecimiento" type="date" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} />
                )}
              </div>
              <Input id="edit-occupation" label="Profesión u oficio (opcional)" value={occupation} onChange={(e) => setOccupation(e.target.value)} />
              <Input id="edit-characteristics" label="Cualidad principal (opcional)" value={characteristics} onChange={(e) => setCharacteristics(e.target.value)} />
              <Input id="edit-hobbies" label="Pasatiempos (opcional)" value={hobbies} onChange={(e) => setHobbies(e.target.value)} />
              <Input id="edit-biography" label="Biografía breve (opcional)" value={biography} onChange={(e) => setBiography(e.target.value)} />
              <Input id="edit-notes" label="Notas familiares (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </>
          ) : action === 'event' ? (
            <>
              <Input id="event-title" label="Título del evento" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required />
              <Input id="event-date" label="Fecha (opcional)" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </>
          ) : (
            <>
              <Input id="relative-first-name" label="Nombre" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              <Input id="relative-last-name" label="Apellido (opcional)" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              <div className="rounded-lg border border-border bg-parchment/40 p-3 space-y-2">
                <p className="text-sm text-fg-secondary">
                  Si ya está en este árbol, vincula su ficha para evitar duplicarla.
                </p>
                {linkablePersons.length > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    disabled={busy}
                    onClick={() => setExistingPersonPickerOpen(true)}
                  >
                    Vincular familiar existente ({linkablePersons.length})
                  </Button>
                ) : (
                  <p className="text-sm text-fg-secondary">
                    No hay otras personas disponibles para esta relación en este árbol.
                  </p>
                )}
              </div>
            </>
          )}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <Button type="submit" isLoading={busy} fullWidth>Guardar</Button>
        </form>
      </Modal>
    </>
  );
}
