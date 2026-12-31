import { describe, expect, it } from 'vitest';
import type { Person, Relationship } from '../core/db/schema';
import {
  deriveAuntsAndUncles,
  deriveCousins,
  deriveKinships,
  deriveSiblings,
  findPotentialDuplicatePersons,
  isDuplicateRelationship,
} from '../features/relationship/services/kinship';
import { siblingsOf } from '../features/tree/utils/treeLayout';

function relation(id: string, type: string, person1Id: string, person2Id: string): Relationship {
  return {
    id,
    treeId: 'tree',
    type,
    person1Id,
    person2Id,
    createdAt: 0,
    updatedAt: 0,
    serverVersion: 0,
    localRevision: 1,
    syncStatus: 'pending',
    deletedAt: null,
  };
}

function person(id: string, firstName: string, lastName?: string, birthYear?: number): Person {
  return {
    id,
    treeId: 'tree',
    firstName,
    lastName,
    lifeStatus: 'alive',
    birthDate: birthYear ? { year: birthYear } : undefined,
    createdAt: 0,
    updatedAt: 0,
    serverVersion: 0,
    localRevision: 1,
    syncStatus: 'pending',
    deletedAt: null,
  };
}

describe('derived kinship', () => {
  it('calculates grandparents, siblings, aunts, uncles and cousins', () => {
    const relationships = [
      relation('gp-p', 'parent', 'grandparent', 'parent'),
      relation('gp-aunt', 'parent', 'grandparent', 'aunt'),
      relation('p-me', 'parent', 'parent', 'me'),
      relation('p-sibling', 'parent', 'parent', 'sibling'),
      relation('aunt-cousin', 'parent', 'aunt', 'cousin'),
    ];

    expect(deriveAuntsAndUncles('me', relationships)).toContain('aunt');
    expect(deriveCousins('me', relationships)).toContain('cousin');

    const kinships = deriveKinships('me', relationships);
    expect(kinships).toContainEqual({ personId: 'grandparent', label: 'abuelo/abuela' });
    expect(kinships).toContainEqual({ personId: 'sibling', label: 'hermano/hermana' });
    expect(kinships).toContainEqual({ personId: 'aunt', label: 'tío/tía' });
    expect(kinships).toContainEqual({ personId: 'cousin', label: 'primo/prima' });
  });

  it('supports multiple generations and a reconstituted family', () => {
    const relationships = [
      relation('grand-parent', 'parent', 'grandparent', 'parent'),
      relation('parent-me', 'parent', 'parent', 'me'),
      relation('me-child', 'parent', 'me', 'child'),
      relation('child-grandchild', 'parent', 'child', 'grandchild'),
      relation('grandchild-great', 'parent', 'grandchild', 'greatGrandchild'),
      relation('me-spouse', 'spouse', 'me', 'spouse'),
      relation('spouse-ex', 'former-spouse', 'me', 'former'),
      relation('former-child', 'parent', 'former', 'sharedChild'),
    ];

    const kinships = deriveKinships('me', relationships);
    expect(kinships).toContainEqual({ personId: 'grandchild', label: 'nieto/nieta' });
    expect(kinships).toContainEqual({ personId: 'greatGrandchild', label: 'bisnieto/bisnieta' });
  });

  it('treats explicit sibling links symmetrically without inventing shared parents', () => {
    const relationships = [
      relation('explicit-sibling', 'sibling', 'me', 'sibling'),
      relation('deleted-sibling', 'sibling', 'me', 'deleted'),
    ];
    relationships[1].deletedAt = 1;

    expect(siblingsOf('sibling', relationships)).toEqual(['me']);
    expect(deriveSiblings('sibling', relationships)).toEqual(['me']);
    expect(deriveKinships('sibling', relationships)).toContainEqual({
      personId: 'me',
      label: 'hermano/hermana',
    });
    expect(isDuplicateRelationship(
      relation('reversed-sibling', 'sibling', 'sibling', 'me'),
      relationships,
    )).toBe(true);
  });

  it('prevents duplicate names and relationships from being mistaken for new records', () => {
    const persons = [
      person('me', 'Ana', 'Rojas', 1980),
      person('same-name', 'Ana', 'Rojas', 1980),
      person('accent', 'Ána', 'Rojas', 1980),
      person('different-tree', 'Ana', 'Rojas', 1980),
    ];
    persons[3].treeId = 'another';

    expect(findPotentialDuplicatePersons(persons, 'me').map((item) => item.id))
      .toContain('same-name');

    const existing = [relation('partner', 'spouse', 'me', 'partner')];
    expect(isDuplicateRelationship(
      relation('partner-reversed', 'spouse', 'partner', 'me'),
      existing,
    )).toBe(true);
    expect(isDuplicateRelationship(
      relation('child', 'parent', 'partner', 'me'),
      existing,
    )).toBe(false);
  });
});
