import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPage } from '../pages/AuthPage';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signInWithOAuth: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock('../core/supabase', () => ({
  supabase: { auth },
  isSupabaseConfigured: () => true,
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/auth']}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={<div>Inicio</div>} />
        <Route path="/invitar" element={<div>Invitación pendiente</div>} />
      </Routes>
    </MemoryRouter>
  );
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: 'familia@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'segura123' },
  });
}

beforeEach(() => {
  sessionStorage.clear();
  vi.clearAllMocks();
  auth.signInWithPassword.mockResolvedValue({ data: { session: {} }, error: null });
  auth.signInWithOAuth.mockResolvedValue({ data: {}, error: null });
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  auth.updateUser.mockResolvedValue({ data: { user: {} }, error: null });
  auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
});

describe('AuthPage', () => {
  it('starts Google sign-in with the application callback', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar con Google' }));

    await waitFor(() => expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: expect.objectContaining({
        redirectTo: expect.stringContaining('/auth'),
        queryParams: { prompt: 'select_account' },
      }),
    }));
  });

  it('signs in with email and password', async () => {
    renderPage();
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'familia@example.com',
      password: 'segura123',
    }));
    expect(await screen.findByText('Inicio')).toBeInTheDocument();
  });

  it('returns to a pending invitation after signing in', async () => {
    sessionStorage.setItem('arbol-gen-pro:pending-invitation', 'secret');
    renderPage();
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByText('Invitación pendiente')).toBeInTheDocument();
  });

  it('registers a new account', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Crear una/ }));
    fillCredentials();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: 'familia@example.com',
      password: 'segura123',
    })));
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('requests password recovery without asking for a password', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Olvidé mi contraseña' }));
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'familia@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    await waitFor(() => expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'familia@example.com',
      expect.objectContaining({ redirectTo: expect.stringContaining('/auth') })
    ));
  });

  it('updates the password after a recovery session starts', async () => {
    renderPage();
    const listener = auth.onAuthStateChange.mock.calls[0][0];
    listener('PASSWORD_RECOVERY', {});
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'nueva-segura-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));

    await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({
      password: 'nueva-segura-123',
    }));
  });
});
