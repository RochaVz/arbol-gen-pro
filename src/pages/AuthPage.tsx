import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../core/supabase';
import { ButtonV2 as Button, InputV2 as Input } from '../shared/components/ui';
import { useToast } from '../shared/hooks/useToast';
import { INVITATION_TOKEN_KEY, INVITATION_TREE_KEY } from '../features/family-tree/services/treeSharing';

type AuthMode = 'sign-in' | 'sign-up' | 'reset' | 'new-password';

const modeCopy: Record<AuthMode, { title: string; description: string; submit: string }> = {
  'sign-in': {
    title: 'Accede a tu árbol familiar',
    description: 'Inicia sesión para sincronizar tus recuerdos entre dispositivos.',
    submit: 'Iniciar sesión',
  },
  'sign-up': {
    title: 'Crea tu cuenta',
    description: 'Registra una cuenta para sincronizar y compartir tu árbol familiar.',
    submit: 'Crear cuenta',
  },
  reset: {
    title: 'Recupera tu acceso',
    description: 'Te enviaremos un enlace para restablecer tu contraseña.',
    submit: 'Enviar enlace',
  },
  'new-password': {
    title: 'Define una contraseña nueva',
    description: 'Escribe la contraseña que usarás a partir de ahora.',
    submit: 'Actualizar contraseña',
  },
};

function friendlyAuthError(error: Error): string {
  const message = error.message.toLowerCase();
  if (message.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (message.includes('email not confirmed')) return 'Confirma tu correo antes de iniciar sesión.';
  if (message.includes('already registered')) return 'Este correo ya tiene una cuenta registrada.';
  if (message.includes('password should be')) return 'La contraseña debe tener al menos 6 caracteres.';
  return 'No se pudo completar la solicitud. Revisa los datos e inténtalo de nuevo.';
}

export function AuthPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = modeCopy[mode];
  const destination = () => sessionStorage.getItem(INVITATION_TOKEN_KEY) || sessionStorage.getItem(INVITATION_TREE_KEY)
    ? '/invitar'
    : '/';

  const continueWithGoogle = async () => {
    if (!supabase || !isSupabaseConfigured()) {
      setError('La sincronización remota no está configurada en este entorno.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth`,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (googleError) throw googleError;
    } catch (cause) {
      setError(friendlyAuthError(cause instanceof Error ? cause : new Error(String(cause))));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setMode('new-password');
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session &&
        (sessionStorage.getItem(INVITATION_TOKEN_KEY) || sessionStorage.getItem(INVITATION_TREE_KEY))) {
        navigate('/invitar', { replace: true });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !isSupabaseConfigured()) {
      setError('La sincronización remota no está configurada en este entorno.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (resetError) throw resetError;
        addToast('Revisa tu correo para restablecer la contraseña.', 'success');
        setMode('sign-in');
        return;
      }

      if (mode === 'new-password') {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        addToast('Contraseña actualizada.', 'success');
        navigate(destination());
        return;
      }

      if (mode === 'sign-up') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          addToast('Cuenta creada y sesión iniciada.', 'success');
          navigate(destination());
        } else {
          addToast('Revisa tu correo para confirmar la cuenta.', 'success');
          setMode('sign-in');
        }
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
      addToast('Sesión iniciada.', 'success');
      navigate(destination());
    } catch (cause) {
      setError(friendlyAuthError(cause instanceof Error ? cause : new Error(String(cause))));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <Button variant="ghost" size="sm" onClick={() => navigate('/')} icon={<ArrowLeft />}>
        Volver al modo local
      </Button>

      <section className="vintage-card mt-6 rounded-2xl p-6 sm:p-8">
        <ShieldCheck className="h-12 w-12 text-primary-600" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-bold">{copy.title}</h1>
        <p className="mt-2 text-fg-secondary">{copy.description}</p>

        <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)}>
          {mode !== 'new-password' && (
            <Input
              id="auth-email"
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              icon={<Mail className="h-4 w-4" />}
            />
          )}
          {mode !== 'reset' && (
            <Input
              id="auth-password"
              label="Contraseña"
              type="password"
              autoComplete={mode === 'sign-up' || mode === 'new-password' ? 'new-password' : 'current-password'}
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              icon={<KeyRound className="h-4 w-4" />}
            />
          )}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" fullWidth isLoading={busy}>{copy.submit}</Button>
        </form>

        {(mode === 'sign-in' || mode === 'sign-up') && (
          <div className="mt-4">
            <div className="flex items-center gap-3 mb-4" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs text-fg-secondary">o continúa con</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              isLoading={busy}
              onClick={() => void continueWithGoogle()}
            >
              Continuar con Google
            </Button>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 text-sm">
          {mode === 'sign-in' && (
            <>
              <button className="text-primary-700 underline underline-offset-2" onClick={() => setMode('reset')}>
                Olvidé mi contraseña
              </button>
              <button className="text-fg-secondary" onClick={() => setMode('sign-up')}>
                ¿Aún no tienes cuenta? <span className="font-semibold text-primary-700">Crear una</span>
              </button>
            </>
          )}
          {mode !== 'sign-in' && (
            <button className="text-primary-700 underline underline-offset-2" onClick={() => setMode('sign-in')}>
              Ya tengo una cuenta
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
