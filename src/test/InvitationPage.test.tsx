import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InvitationPage } from '../pages/InvitationPage';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  accept: vi.fn(),
  snapshot: vi.fn(),
  pull: vi.fn(),
  cursor: vi.fn(),
  getTree: vi.fn(),
  load: vi.fn(),
  select: vi.fn(),
}));
vi.mock('../core/supabase', () => ({ supabase: { auth: { getSession: mocks.getSession } } }));
vi.mock('../core/db', () => ({ db: { trees: { get: mocks.getTree } } }));
vi.mock('../core/sync/pullClient', () => ({ pullChanges: mocks.pull, pullTreeSnapshot: mocks.snapshot, setPullCursor: mocks.cursor }));
vi.mock('../store', () => ({
  usePersonStore: Object.assign(
    (selector: (state: { load: typeof mocks.load; error: null }) => unknown) =>
      selector({ load: mocks.load, error: null }),
    { getState: () => ({ error: null }) }
  ),
  useTreeStore: Object.assign(
    (selector: (state: { load: typeof mocks.load; setActiveTreeId: typeof mocks.select }) => unknown) =>
      selector({ load: mocks.load, setActiveTreeId: mocks.select }),
    { getState: () => ({ error: null, trees: [{ id: 'tree-1' }] }) }
  ),
}));
vi.mock('../features/family-tree/services/treeSharing', () => ({
  acceptTreeShareLink: mocks.accept,
  INVITATION_TOKEN_KEY: 'pending-token',
  INVITATION_TREE_KEY: 'joined-tree',
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/invitar']}>
      <Routes>
        <Route path="/invitar" element={<InvitationPage />} />
        <Route path="/auth" element={<div>Autenticación</div>} />
        <Route path="/tree" element={<div>Árbol abierto</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  window.history.replaceState({}, '', '/invitar#token=secret');
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'user' } } }, error: null });
  mocks.accept.mockResolvedValue('tree-1');
  mocks.snapshot.mockResolvedValue({ ok: true });
  mocks.pull.mockResolvedValue({ ok: true });
  mocks.getTree.mockResolvedValue({ id: 'tree-1', deletedAt: null });
  mocks.load.mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); sessionStorage.clear(); window.history.replaceState({}, '', '/'); });

describe('InvitationPage', () => {
  it('keeps the invitation through sign-in without leaving the token in the URL', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByText('Autenticación')).toBeInTheDocument();
    expect(sessionStorage.getItem('pending-token')).toBe('secret');
    expect(window.location.hash).toBe('');
  });

  it('accepts and downloads the existing tree before opening it', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Aceptar invitación' }));
    expect(await screen.findByText('Árbol abierto')).toBeInTheDocument();
    expect(mocks.accept).toHaveBeenCalledWith('secret');
    expect(mocks.snapshot).toHaveBeenCalledWith('tree-1');
    expect(mocks.cursor).toHaveBeenCalledWith(0, 'tree-1');
    expect(mocks.pull).toHaveBeenCalledWith('tree-1');
    expect(mocks.select).toHaveBeenCalledWith('tree-1');
    expect(sessionStorage.getItem('pending-token')).toBeNull();
  });

  it('retries a failed download without requiring the invitation again', async () => {
    mocks.snapshot.mockResolvedValueOnce({ ok: false, message: 'Sin conexión' }).mockResolvedValueOnce({ ok: true });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Aceptar invitación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar descarga' }));
    await waitFor(() => expect(screen.getByText('Árbol abierto')).toBeInTheDocument());
    expect(mocks.accept).toHaveBeenCalledTimes(1);
  });
});
