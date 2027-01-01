import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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

  describe('HeirloomTree mobile controls', () => {
    const props = {
      treeName: 'Familia',
      persons,
      relationships: [],
      photos: {},
      onSelectPerson: vi.fn(),
    };

    it('fits a narrow viewport and lets the user restore the fitted size', () => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
      render(<HeirloomTree {...props} />);
      const percentage = screen.getByText(/\d+%/);
      const fitted = percentage.textContent;
      expect(parseInt(fitted ?? '0', 10)).toBeLessThan(100);
      fireEvent.click(screen.getByRole('button', { name: '+ Acercar' }));
      expect(percentage.textContent).not.toBe(fitted);
      fireEvent.click(screen.getByRole('button', { name: 'Ajustar pantalla' }));
      expect(percentage.textContent).toBe(fitted);
    });

    it('zooms with two fingers without selecting a person', () => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
      render(<HeirloomTree {...props} />);
      const viewport = screen.getByRole('region', { name: 'Árbol genealógico' });
      const percentage = screen.getByText(/\d+%/);
      const before = parseInt(percentage.textContent ?? '0', 10);
      fireEvent.touchStart(viewport, { touches: [{ clientX: 100, clientY: 100 }, { clientX: 200, clientY: 100 }] });
      fireEvent.touchMove(viewport, { touches: [{ clientX: 50, clientY: 100 }, { clientX: 250, clientY: 100 }] });
      expect(parseInt(percentage.textContent ?? '0', 10)).toBeGreaterThan(before);
      expect(props.onSelectPerson).not.toHaveBeenCalled();
    });

    it('keeps the chosen zoom when only the viewport height changes', () => {
      let notifyResize = () => {};
      class TestResizeObserver implements ResizeObserver {
        constructor(callback: ResizeObserverCallback) {
          notifyResize = () => callback([], this);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      vi.stubGlobal('ResizeObserver', TestResizeObserver);
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
      render(<HeirloomTree {...props} />);
      fireEvent.click(screen.getByRole('button', { name: '+ Acercar' }));
      const zoom = screen.getByText(/\d+%/);
      const chosen = zoom.textContent;
      act(() => notifyResize());
      expect(zoom.textContent).toBe(chosen);
    });

    it('changes the visual design without changing the displayed family', () => {
      render(<HeirloomTree {...props} />);
      const viewport = screen.getByRole('region', { name: 'Árbol genealógico' });
      const sheet = viewport.firstElementChild as HTMLElement;
      const original = sheet.style.backgroundColor;
      fireEvent.change(screen.getByLabelText('Diseño'), { target: { value: 'cielo' } });
      expect(sheet.style.backgroundColor).not.toBe(original);
      expect(screen.getByRole('button', { name: /Ana/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Luis/ })).toBeInTheDocument();
    });
  });
});
