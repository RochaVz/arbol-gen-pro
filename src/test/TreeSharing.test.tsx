import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TreeSharing } from '../features/family-tree/components/TreeSharing';

const sharing = vi.hoisted(() => ({
  createTreeShareLink: vi.fn(),
  revokeTreeShareLink: vi.fn(),
}));
vi.mock('../features/family-tree/services/treeSharing', () => sharing);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  sharing.createTreeShareLink.mockResolvedValue('https://example.test/invitar#token=secret');
  sharing.revokeTreeShareLink.mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('TreeSharing', () => {
  it('creates a WhatsApp invitation and revokes it without removing existing collaborators', async () => {
    render(<TreeSharing treeId="tree-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir para colaborar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear enlace' }));
    const whatsapp = await screen.findByRole('link', { name: 'Enviar por WhatsApp' });
    expect(whatsapp.getAttribute('href')).toContain(encodeURIComponent('https://example.test/invitar#token=secret'));
    expect(sharing.createTreeShareLink).toHaveBeenCalledWith('tree-1');
    fireEvent.click(screen.getByRole('button', { name: 'Revocar enlace' }));
    await waitFor(() => expect(sharing.revokeTreeShareLink).toHaveBeenCalledWith('tree-1'));
    expect(await screen.findByRole('status')).toHaveTextContent('colaboradores existentes conservan');
    expect(screen.queryByRole('link', { name: 'Enviar por WhatsApp' })).not.toBeInTheDocument();
  });

  it('shows an error instead of offering a link if creation fails', async () => {
    sharing.createTreeShareLink.mockRejectedValue(new Error('Sincroniza primero el árbol.'));
    render(<TreeSharing treeId="tree-1" />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir para colaborar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear enlace' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sincroniza primero');
    expect(screen.queryByRole('link', { name: 'Enviar por WhatsApp' })).not.toBeInTheDocument();
  });
});
