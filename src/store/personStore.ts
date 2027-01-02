import { create } from 'zustand';
import {
  eventRepository,
  personRepository,
  photoRepository,
  relationshipRepository,
} from '../core/db';
import type { Event, Person, Photo, Relationship } from '../core/db';
import { getPhotoBlobs } from '../features/photo/services/photoStorage';

interface PersonStore {
  persons: Person[];
  relationships: Relationship[];
  events: Event[];
  photos: Photo[];
  personPhotoUrls: Record<string, string>;
  selectedPersonId: string | null;
  isLoading: boolean;
  error: string | null;
  setSelectedPerson: (id: string | null) => void;
  load: () => Promise<void>;
  addPerson: (person: Person) => Promise<void>;
  updatePerson: (id: string, updates: Partial<Person>) => Promise<void>;
  removePerson: (id: string) => Promise<void>;
  addRelationship: (relationship: Relationship) => Promise<void>;
  addEvent: (event: Event) => Promise<void>;
  addPhoto: (photo: Photo) => Promise<void>;
}

export const usePersonStore = create<PersonStore>((set, get) => ({
  persons: [],
  relationships: [],
  events: [],
  photos: [],
  personPhotoUrls: {},
  selectedPersonId: null,
  isLoading: false,
  error: null,
  setSelectedPerson: (id) => set({ selectedPersonId: id }),
  load: async () => {
    set({ isLoading: true, error: null });
    try {
      const [persons, relationships, events, photos] = await Promise.all([
        personRepository.list(),
        relationshipRepository.list(),
        eventRepository.list(),
        photoRepository.list(),
      ]);

      Object.values(get().personPhotoUrls).forEach((url) => {
        try { URL.revokeObjectURL(url); } catch { /* The URL may already be revoked. */ }
      });

      const personPhotoUrls: Record<string, string> = {};
      await Promise.all(persons.map(async (person) => {
        const photo = photos
          .filter((item) => item.personId === person.id && !item.deletedAt)
          .sort((a, b) => b.createdAt - a.createdAt)[0];
        if (!photo) return;
        try {
          const blobs = await getPhotoBlobs(photo.id);
          const thumbnail = blobs.find((item) => item.kind === 'thumbnail') ?? blobs[0];
          if (thumbnail?.blob) personPhotoUrls[person.id] = URL.createObjectURL(thumbnail.blob);
        } catch { /* A missing local blob should not block the domain data load. */ }
      }));

      set({ persons, relationships, events, photos, personPhotoUrls, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },
  addPerson: async (person) => {
    await personRepository.create(person);
    await get().load();
  },
  updatePerson: async (id, updates) => {
    await personRepository.update(id, updates);
    await get().load();
  },
  removePerson: async (id) => {
    await personRepository.delete(id);
    await get().load();
  },
  addRelationship: async (relationship) => {
    await relationshipRepository.create(relationship);
    await get().load();
  },
  addEvent: async (event) => {
    await eventRepository.create(event);
    await get().load();
  },
  addPhoto: async (photo) => {
    await photoRepository.create(photo);
    await get().load();
  },
}));
