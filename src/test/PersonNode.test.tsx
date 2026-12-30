import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { PersonNode } from '../features/person/components/PersonNode';
import type { Person } from '../core/db';

const base: Person = {
  id: 'person-1',
  treeId: 'tree-1',
  firstName: 'Carlos',
  lastName: 'Rocha',
  birthDate: { year: 1955 },
  lifeStatus: 'alive',
  createdAt: 1,
  updatedAt: 1,
  serverVersion: 0,
  localRevision: 0,
  syncStatus: 'pending',
  deletedAt: null,
};

describe('PersonNode Premium Component', () => {
  test('renders the person name and accessible avatar', () => {
    render(<PersonNode person={base} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Carlos Rocha' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Carlos Rocha foto familiar' })).toHaveTextContent('CR');
  });

  test('renders life status and dates', () => {
    render(<PersonNode person={base} />);
    expect(screen.getByText('🟢 Vivo')).toBeInTheDocument();
    expect(screen.getByText('1955 – presente')).toBeInTheDocument();
  });

  test('emits onSelect with the person id', () => {
    const onSelect = vi.fn();
    render(<PersonNode person={base} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'Carlos Rocha' }));
    expect(onSelect).toHaveBeenCalledWith('person-1');
  });

  test('renders a provided photo and tags', () => {
    render(
      <PersonNode
        person={base}
        photoUrl="https://example.com/photo.jpg"
        tags={['fundador', 'padre']}
      />
    );
    expect(screen.getByRole('img', { name: 'Carlos Rocha foto familiar' }))
      .toHaveAttribute('src', 'https://example.com/photo.jpg');
    expect(screen.getByText('fundador')).toBeInTheDocument();
    expect(screen.getByText('padre')).toBeInTheDocument();
  });

  test('renders deceased details', () => {
    render(
      <PersonNode
        person={{ ...base, lifeStatus: 'deceased', deathDate: { year: 2020 } }}
      />
    );
    expect(screen.getByText('1955 – 2020')).toBeInTheDocument();
    expect(screen.getByText('⚰️ Fallecido')).toBeInTheDocument();
  });
});
