import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import type { Person, Relationship } from '../core/db';
import { HeirloomTree } from '../features/family-tree/components/HeirloomTree';

const basePerson = {
  treeId: 'tree',
  lifeStatus: 'alive' as const,
  createdAt: 0,
  updatedAt: 0,
  serverVersion: 0,
  localRevision: 0,
  syncStatus: 'synced' as const,
  deletedAt: null,
};

const persons: Person[] = [
  { ...basePerson, id: 'ana', firstName: 'Ana' },
  { ...basePerson, id: 'luis', firstName: 'Luis' },
];

function siblingRelationship(deletedAt: number | null = null): Relationship {
  return {
    id: 'sibling-link',
    treeId: 'tree',
    type: 'sibling',
    person1Id: 'ana',
    person2Id: 'luis',
    createdAt: 0,
    updatedAt: 0,
    serverVersion: 0,
    localRevision: 0,
    syncStatus: 'synced',
    deletedAt,
  };
}

afterEach(cleanup);

describe('HeirloomTree sibling links', () => {
  it('renders an explicit sibling connector but not for deleted links', () => {
    const props = {
      treeName: 'Familia',
      persons,
      photos: {},
      onSelectPerson: () => {},
    };

    const { container, rerender } = render(
      <HeirloomTree {...props} relationships={[siblingRelationship()]} />
    );
    expect(container.querySelectorAll('path[stroke-dasharray="7 6"]')).toHaveLength(1);

    rerender(
      <HeirloomTree {...props} relationships={[siblingRelationship(1)]} />
    );
    expect(container.querySelectorAll('path[stroke-dasharray="7 6"]')).toHaveLength(0);
  });
});
