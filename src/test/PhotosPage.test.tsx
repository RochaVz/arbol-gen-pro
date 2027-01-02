import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../store', () => ({
  usePersonStore: (selector: (state: unknown) => unknown) => selector({
    persons: [{ id: 'person', treeId: 'tree', firstName: 'Ana', deletedAt: null }],
    photos: [
      { id: 'one', personId: 'person', treeId: 'tree', deletedAt: null },
      { id: 'two', personId: 'person', treeId: 'tree', deletedAt: null },
      { id: 'deleted', personId: 'person', treeId: 'tree', deletedAt: 1 },
    ],
  }),
  useTreeStore: (selector: (state: unknown) => unknown) => selector({ activeTreeId: 'tree' }),
}));
vi.mock('../features/photo/hooks/usePhotoUrls', () => ({
  usePhotoUrls: () => ({ urls: { one: 'blob:one', two: 'https://example.test/two' }, failedIds: [], loading: false }),
}));
import { PhotosPage } from '../pages/PhotosPage';

describe('álbum de fotografías', () => {
  it('muestra todas las fotos de la persona en lugar de tratar su retrato como un arreglo', () => {
    render(<MemoryRouter><PhotosPage /></MemoryRouter>);
    expect(screen.getAllByRole('img', { name: 'Ana' })).toHaveLength(2);
    expect(screen.getByText('2 fotos')).toBeInTheDocument();
  });
});
