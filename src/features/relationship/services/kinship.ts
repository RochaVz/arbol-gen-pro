import type { Person, Relationship } from '../../../core/db/schema';
export { isDuplicateRelationship } from '../../../shared/utils/validation';
import { childrenOf, parentsOf, siblingsOf, spousesOf } from '../../tree/utils/treeLayout';

export type KinshipLabel =
  | 'padre/madre'
  | 'hijo/hija'
  | 'hermano/hermana'
  | 'abuelo/abuela'
  | 'nieto/nieta'
  | 'bisabuelo/bisabuela'
  | 'bisnieto/bisnieta'
  | 'tío/tía'
  | 'primo/prima'
  | 'pareja'
  | 'excónyuge'
  | 'cuñado/cuñada'
  | 'suegro/suegra'
  | 'yerno/nuera'
  | 'sobrino/sobrina';

export interface DerivedKinship {
  personId: string;
  label: KinshipLabel;
}

function partyStatus(rel: Relationship): 'current' | 'former' {
  const type = String(rel.type ?? '').toLowerCase();
  return type.includes('ex') || type.includes('former') || type.includes('separ') || type.includes('divorc')
    ? 'former'
    : 'current';
}

export function deriveKinships(personId: string, relationships: Relationship[]): DerivedKinship[] {
  const active = relationships.filter((relation) => !relation.deletedAt);
  const result = new Map<string, KinshipLabel>();
  const add = (id: string, label: KinshipLabel) => {
    if (!id || id === personId) return;
    if (!result.has(id)) result.set(id, label);
  };

  for (const parentId of parentsOf(personId, active)) {
    add(parentId, 'padre/madre');

    for (const grandparentId of parentsOf(parentId, active)) {
      add(grandparentId, 'abuelo/abuela');
      for (const greatGrandparentId of parentsOf(grandparentId, active)) {
        add(greatGrandparentId, 'bisabuelo/bisabuela');
      }
    }

    for (const siblingId of childrenOf(parentId, active)) {
      if (siblingId !== personId) add(siblingId, 'hermano/hermana');
    }
  }

  for (const childId of childrenOf(personId, active)) {
    add(childId, 'hijo/hija');
    for (const grandchildId of childrenOf(childId, active)) {
      add(grandchildId, 'nieto/nieta');
      for (const greatGrandchildId of childrenOf(grandchildId, active)) {
        add(greatGrandchildId, 'bisnieto/bisnieta');
      }
    }
  }

  for (const siblingId of deriveSiblings(personId, active)) {
    add(siblingId, 'hermano/hermana');
    for (const siblingChildId of childrenOf(siblingId, active)) {
      add(siblingChildId, 'sobrino/sobrina');
    }

    for (const auntOrUncleId of spousesOf(siblingId, active)) {
      add(auntOrUncleId, 'cuñado/cuñada');
    }
  }

  for (const spouseId of spousesOf(personId, active)) {
    const relation = active.find((item) => {
      const from = item.person1Id ?? item.personId;
      const to = item.person2Id ?? item.relativeId;
      return (from === personId && to === spouseId) || (to === personId && from === spouseId);
    });
    add(spouseId, relation && partyStatus(relation) === 'former' ? 'excónyuge' : 'pareja');

    for (const inLawParentId of parentsOf(spouseId, active)) {
      add(inLawParentId, 'suegro/suegra');
    }
    for (const spouseSiblingId of deriveSiblings(spouseId, active)) {
      add(spouseSiblingId, 'cuñado/cuñada');
    }
  }

  for (const uncleOrAuntId of deriveAuntsAndUncles(personId, active)) {
    add(uncleOrAuntId, 'tío/tía');
  }

  for (const cousinId of deriveCousins(personId, active)) {
    add(cousinId, 'primo/prima');
  }

  for (const siblingId of deriveSiblings(personId, active)) {
    for (const siblingSpouseId of spousesOf(siblingId, active)) {
      add(siblingSpouseId, 'cuñado/cuñada');
    }
  }

  for (const childId of childrenOf(personId, active)) {
    for (const childSpouseId of spousesOf(childId, active)) {
      add(childSpouseId, 'yerno/nuera');
    }
  }

  const directIds = new Set([
    ...parentsOf(personId, active),
    ...childrenOf(personId, active),
    ...spousesOf(personId, active),
  ]);
  return Array.from(result.entries())
    .filter(([personIdValue]) => !directIds.has(personIdValue))
    .map(([personIdValue, label]) => ({
      personId: personIdValue,
      label,
    }));
}

export function deriveSiblings(personId: string, relationships: Relationship[]): string[] {
  const active = relationships.filter((relation) => !relation.deletedAt);
  const siblingIds = new Set(siblingsOf(personId, active));
  for (const parentId of parentsOf(personId, active)) {
    for (const childId of childrenOf(parentId, active)) {
      if (childId !== personId) siblingIds.add(childId);
    }
  }
  return Array.from(siblingIds);
}

export function deriveAuntsAndUncles(personId: string, relationships: Relationship[]): string[] {
  const active = relationships.filter((relation) => !relation.deletedAt);
  const auntAndUncleIds = new Set<string>();
  for (const parentId of parentsOf(personId, active)) {
    for (const siblingId of deriveSiblings(parentId, active)) {
      auntAndUncleIds.add(siblingId);
      for (const spouseId of spousesOf(siblingId, active)) auntAndUncleIds.add(spouseId);
    }
  }
  return Array.from(auntAndUncleIds);
}

export function deriveCousins(personId: string, relationships: Relationship[]): string[] {
  const active = relationships.filter((relation) => !relation.deletedAt);
  const cousinIds = new Set<string>();
  for (const auntOrUncleId of deriveAuntsAndUncles(personId, active)) {
    for (const cousinId of childrenOf(auntOrUncleId, active)) {
      if (cousinId !== personId) cousinIds.add(cousinId);
    }
  }
  return Array.from(cousinIds);
}

export function findPotentialDuplicatePersons(persons: Person[], personId: string): Person[] {
  const target = persons.find((person) => person.id === personId && !person.deletedAt);
  if (!target) return [];
  const normalize = (value?: string) => (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const targetName = normalize([target.firstName, target.secondName, target.lastName].filter(Boolean).join(' '));
  const targetBirthYear = target.birthDate?.year;
  return persons.filter((person) => {
    if (person.id === personId || person.deletedAt) return false;
    if (person.treeId !== target.treeId) return false;
    const name = normalize([person.firstName, person.secondName, person.lastName].filter(Boolean).join(' '));
    if (name && name === targetName) return true;
    return targetBirthYear !== undefined
      && person.birthDate?.year === targetBirthYear
      && normalize(person.firstName) === normalize(target.firstName)
      && normalize(person.lastName) === normalize(target.lastName);
  });
}
