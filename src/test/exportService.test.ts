import { describe, expect, it } from 'vitest';
import { exportToGedcom, exportToJson } from '../features/export/exportService';
import type { Person, Relationship, Tree } from '../core/db/schema';

const baseEntity = {
  createdAt: 1,
  updatedAt: 1,
  serverVersion: 0,
  localRevision: 1,
  syncStatus: 'synced' as const,
  deletedAt: null,
};

describe('family exports', () => {
  it('exports JSON with the active bundle', () => {
    const tree: Tree = { ...baseEntity, id: 'tree', name: 'Familia', ownerId: 'owner' };
    const json = exportToJson({
      tree,
      persons: [],
      relationships: [],
      events: [],
      exportedAt: '2026-12-30',
    });
    expect(JSON.parse(json)).toMatchObject({ tree: { name: 'Familia' } });
  });

  it('exports parent-child relations and unknown genders without name assumptions', () => {
    const mother: Person = {
      ...baseEntity,
      id: 'mother',
      treeId: 'tree',
      firstName: 'María',
      secondName: 'Luisa',
      lastName: 'Rojas',
      nickname: 'Mary',
      lifeStatus: 'alive',
      sex: 'female',
    };
    const partner: Person = {
      ...baseEntity,
      id: 'partner',
      treeId: 'tree',
      firstName: 'Alex',
      lifeStatus: 'alive',
      sex: 'unknown',
    };
    const child: Person = {
      ...baseEntity,
      id: 'child',
      treeId: 'tree',
      firstName: 'Lucía',
      lifeStatus: 'alive',
    };
    const relationships: Relationship[] = [
      {
        ...baseEntity,
        id: 'partner-rel',
        treeId: 'tree',
        person1Id: 'mother',
        person2Id: 'partner',
        type: 'spouse',
      },
      {
        ...baseEntity,
        id: 'child-rel',
        treeId: 'tree',
        person1Id: 'mother',
        person2Id: 'child',
        type: 'parent',
      },
    ];

    const gedcom = exportToGedcom({
      tree: { ...baseEntity, id: 'tree', name: 'Familia', ownerId: 'owner' },
      persons: [mother, partner, child],
      relationships,
      events: [],
      exportedAt: '2026-12-30',
    });

    expect(gedcom).toContain('1 NAME María Luisa /Rojas/');
    expect(gedcom).toContain('1 NICK Mary');
    expect(gedcom).toContain('1 WIFE @Imother@');
    expect(gedcom).not.toContain('1 HUSB @Ipartner@');
    expect(gedcom).toContain('1 CHIL @Ichild@');
  });
});
