import type { Person, Relationship, Event, Tree, Place } from '../../core/db/schema';
import { isValidPartialDate } from './date';
import { ok, err, type Result } from '../types/common';

export function validatePerson(person: Partial<Person>): Result<Person> {
  const errors: string[] = [];
  if (!person.firstName || !person.firstName.trim()) errors.push('firstName is required');
  if (!person.treeId) errors.push('treeId is required');
  if (person.lifeStatus && !['alive', 'deceased', 'unknown'].includes(person.lifeStatus)) errors.push('invalid lifeStatus');
  if (person.birthDate && !isValidPartialDate(person.birthDate)) errors.push('invalid birthDate');
  if (person.deathDate && !isValidPartialDate(person.deathDate)) errors.push('invalid deathDate');
  if (person.birthDate && person.deathDate) {
    // death should not be before birth (year-level)
    if ((person.deathDate.year ?? 0) < (person.birthDate.year ?? 0)) errors.push('deathDate before birthDate');
  }
  if (errors.length) return err(errors.join('; '));
  return ok(person as Person);
}

export function validateRelationship(
  rel: Partial<Relationship>,
  existingEdges?: { from: string; to: string }[]
): Result<Relationship> {
  const errors: string[] = [];
  if (!rel.treeId) errors.push('treeId is required');
  if (!rel.type?.trim()) errors.push('type is required');
  const from = rel.person1Id ?? rel.personId;
  const to = rel.person2Id ?? rel.relativeId;
  if (!from || !to) errors.push('person ids are required');
  if (from && to && from === to) errors.push('self-relationship not allowed');
  if (rel.startDate && !isValidPartialDate(rel.startDate)) errors.push('invalid startDate');
  if (rel.endDate && !isValidPartialDate(rel.endDate)) errors.push('invalid endDate');
  if (rel.startDate && rel.endDate) {
    // compare by year
    if ((rel.endDate.year ?? 0) < (rel.startDate.year ?? 0)) errors.push('endDate before startDate');
  }
  if (from && to && existingEdges && relationshipKind(String(rel.type ?? '')) === 'parent') {
    const edge = normalizedRelationship(rel);
    if (edge && wouldCreateCycleImport(existingEdges, edge.from, edge.to)) {
      errors.push('relationship creates a cycle');
    }
  }
  if (errors.length) return err(errors.join('; '));
  return ok(rel as Relationship);
}

function relationshipKind(type: string): 'parent' | 'partner' | 'sibling' | 'other' {
  const normalized = type.toLowerCase();
  if (
    normalized.includes('parent') || normalized.includes('father') || normalized.includes('mother') ||
    normalized.includes('padre') || normalized.includes('madre')
  ) return 'parent';
  if (
    normalized.includes('child') || normalized.includes('son') || normalized.includes('daughter') ||
    normalized.includes('hijo') || normalized.includes('hija')
  ) return 'parent';
  if (
    normalized.includes('sibling') || normalized.includes('hermano') || normalized.includes('hermana')
  ) return 'sibling';
  if (
    normalized.includes('spouse') || normalized.includes('partner') || normalized.includes('marriage') ||
    normalized.includes('husband') || normalized.includes('wife') || normalized.includes('union') ||
    normalized.includes('espos') || normalized.includes('pareja') || normalized.includes('matrimonio')
  ) return 'partner';
  return 'other';
}

function normalizedRelationship(rel: Partial<Relationship>): { kind: string; from: string; to: string } | null {
  const first = rel.person1Id ?? rel.personId;
  const second = rel.person2Id ?? rel.relativeId;
  if (!first || !second) return null;
  const type = String(rel.type ?? '').toLowerCase();
  const childToParent = type.includes('child') || type.includes('son') || type.includes('daughter') ||
    type.includes('hijo') || type.includes('hija');
  const kind = relationshipKind(type);
  if (kind === 'sibling') {
    const [from, to] = [first, second].sort();
    return { kind, from, to };
  }
  if (kind === 'partner') {
    const [from, to] = [first, second].sort();
    const former = type.includes('former') || type.includes('ex') ||
      type.includes('separ') || type.includes('divorc');
    return { kind: former ? 'former-partner' : 'partner', from, to };
  }
  if (kind === 'parent') {
    return childToParent
      ? { kind, from: second, to: first }
      : { kind, from: first, to: second };
  }
  return { kind: `${kind}:${type}`, from: first, to: second };
}

export function isDuplicateRelationship(
  candidate: Partial<Relationship>,
  existing: Relationship[]
): boolean {
  const candidateKey = normalizedRelationship(candidate);
  if (!candidateKey) return false;
  return existing.some((relation) => {
    if (relation.deletedAt || relation.id === candidate.id || relation.treeId !== candidate.treeId) return false;
    const existingKey = normalizedRelationship(relation);
    return existingKey?.kind === candidateKey.kind
      && existingKey.from === candidateKey.from
      && existingKey.to === candidateKey.to;
  });
}

export function genealogyEdges(relationships: Relationship[]): Array<{ from: string; to: string }> {
  return relationships.flatMap((relation) => {
    if (relation.deletedAt || relationshipKind(String(relation.type ?? '')) !== 'parent') return [];
    const normalized = normalizedRelationship(relation);
    return normalized ? [{ from: normalized.from, to: normalized.to }] : [];
  });
}

export function validateRelationshipCandidate(
  candidate: Partial<Relationship>,
  existing: Relationship[],
  persons?: Person[],
  additionalEdges: Array<{ from: string; to: string }> = []
): Result<Relationship> {
  if (candidate.deletedAt) return ok(candidate as Relationship);

  const treeRelationships = existing.filter((relation) =>
    relation.treeId === candidate.treeId && relation.id !== candidate.id && !relation.deletedAt
  );
  const from = candidate.person1Id ?? candidate.personId;
  const to = candidate.person2Id ?? candidate.relativeId;
  const validation = from && to
    ? validateRelationship(candidate, [...genealogyEdges(treeRelationships), ...additionalEdges])
    : validateUnlinkedRelationship(candidate);
  if (!validation.ok) return validation;
  if (isDuplicateRelationship(candidate, treeRelationships)) {
    return err('duplicate relationship');
  }

  if (persons && from && to) {
    const personById = new Map(persons.map((person) => [person.id, person]));
    for (const personId of [from, to]) {
      const person = personById.get(personId);
      if (!person || person.treeId !== candidate.treeId) {
        return err('relationship references a missing person or another tree');
      }
    }
  }
  return validation;
}

function validateUnlinkedRelationship(candidate: Partial<Relationship>): Result<Relationship> {
  const errors: string[] = [];
  if (!candidate.treeId) errors.push('treeId is required');
  if (!candidate.type?.trim()) errors.push('type is required');
  if (candidate.startDate && !isValidPartialDate(candidate.startDate)) errors.push('invalid startDate');
  if (candidate.endDate && !isValidPartialDate(candidate.endDate)) errors.push('invalid endDate');
  if (candidate.startDate && candidate.endDate &&
      (candidate.endDate.year ?? 0) < (candidate.startDate.year ?? 0)) {
    errors.push('endDate before startDate');
  }
  return errors.length ? err(errors.join('; ')) : ok(candidate as Relationship);
}

export interface RelationshipIntegrityIssue {
  relationshipId: string;
  reason: string;
}

export function validateRelationshipSet(
  relationships: unknown[],
  persons?: Person[]
): RelationshipIntegrityIssue[] {
  const accepted: Relationship[] = [];
  const seenIds = new Set<string>();
  const issues: RelationshipIntegrityIssue[] = [];

  relationships.forEach((value, index) => {
    const relationshipId = typeof value === 'object' && value !== null && 'id' in value &&
      typeof value.id === 'string' ? value.id : `fila-${index + 1}`;
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      issues.push({ relationshipId, reason: 'invalid relationship record' });
      return;
    }

    const candidate = value as Partial<Relationship>;
    if (!candidate.id || !candidate.treeId || typeof candidate.type !== 'string') {
      issues.push({ relationshipId, reason: 'missing id, tree, or relationship type' });
      return;
    }
    if (seenIds.has(candidate.id)) {
      issues.push({ relationshipId, reason: 'duplicate relationship id' });
      return;
    }
    seenIds.add(candidate.id);

    const result = validateRelationshipCandidate(candidate, accepted, persons);
    if (!result.ok) {
      issues.push({ relationshipId, reason: result.error as string });
      return;
    }
    accepted.push(candidate as Relationship);
  });

  return issues;
}

function wouldCreateCycleImport(edges: { from: string; to: string }[], from: string, to: string): boolean {
  const adj = new Map<string, string[]>();
  for (const edge of [...edges, { from, to }]) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from)!.push(edge.to);
  }
  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  function dfs(node: string): boolean {
    visited.add(node);
    recursionStack.add(node);
    for (const neighbor of adj.get(node) ?? []) {
      if (!visited.has(neighbor)) {
        if (dfs(neighbor)) return true;
      } else if (recursionStack.has(neighbor)) {
        return true;
      }
    }
    recursionStack.delete(node);
    return false;
  }
  for (const node of adj.keys()) if (!visited.has(node) && dfs(node)) return true;
  return false;
}

export function validateEvent(event: Partial<Event>): Result<Event> {
  const errors: string[] = [];
  if (!event.treeId) errors.push('treeId is required');
  if (!event.type) errors.push('type is required');
  if (event.date && !isValidPartialDate(event.date)) errors.push('invalid date');
  if (errors.length) return err(errors.join('; '));
  return ok(event as Event);
}

export function validateTree(tree: Partial<Tree>): Result<Tree> {
  const errors: string[] = [];
  if (!tree.name || !tree.name.trim()) errors.push('name is required');
  if (!tree.ownerId) errors.push('ownerId is required');
  if (errors.length) return err(errors.join('; '));
  return ok(tree as Tree);
}

export function validatePlace(place: Partial<Place>): Result<Place> {
  const errors: string[] = [];
  if (!place.name || !place.name.trim()) errors.push('name is required');
  if (place.country && !/^[A-Z]{2}$/.test(place.country)) errors.push('invalid country code');
  if (errors.length) return err(errors.join('; '));
  return ok(place as Place);
}