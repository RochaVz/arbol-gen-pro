import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './core/supabase';
import { useAppStore } from './store';
import { useToastStore } from './shared/hooks/useToast';
import { PremiumLayout } from './shared/components/PremiumLayout';
import { Toast } from './shared/components/ui';
import { REMOTE_CHANGES_EVENT } from './core/sync/pullClient';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const TreePage = lazy(() => import('./pages/TreePage').then((module) => ({ default: module.TreePage })));
const PersonPage = lazy(() => import('./pages/PersonPage').then((module) => ({ default: module.PersonPage })));
const FamilyPage = lazy(() => import('./pages/FamilyPage').then((module) => ({ default: module.FamilyPage })));
const PhotosPage = lazy(() => import('./pages/PhotosPage').then((module) => ({ default: module.PhotosPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const HelpPage = lazy(() => import('./pages/HelpPage').then((module) => ({ default: module.HelpPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const InvitationPage = lazy(() => import('./pages/InvitationPage').then((module) => ({ default: module.InvitationPage })));

function AppShell() {
  const navigate = useNavigate();
  const load = useAppStore((s) => s.load);
  const { toasts, removeToast, addToast } = useToastStore();
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  // Siempre abrir en modo papel claro cálido, salvo preferencia guardada en oscuro
  useEffect(() => {
    const stored = localStorage.getItem('color-mode');
    if (stored === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSessionEmail(data.session?.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (mounted) setSessionEmail(s?.user?.email ?? null);
    });
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const refresh = () => { void load(); };
    window.addEventListener(REMOTE_CHANGES_EVENT, refresh);
    return () => window.removeEventListener(REMOTE_CHANGES_EVENT, refresh);
  }, [load]);

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      addToast('No se pudo cerrar la sesión.', 'error');
      return;
    }
    setSessionEmail(null);
    addToast('Sesión cerrada. Tus datos locales se conservaron.', 'success');
  };

  return (
    <PremiumLayout
      userEmail={sessionEmail}
      onLogin={supabase ? () => navigate('/auth') : undefined}
      onLogout={supabase && sessionEmail ? handleSignOut : undefined}
    >
      <Suspense fallback={<div className="p-8 text-center text-fg-secondary">Abriendo el álbum…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tree" element={<TreePage />} />
          <Route path="/person/:personId" element={<PersonPage />} />
          <Route path="/family" element={<FamilyPage />} />
          <Route path="/photos" element={<PhotosPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/invitar" element={<InvitationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <div className="fixed bottom-6 right-6 z-50 space-y-2 max-w-sm no-print">
        {toasts.map((toast) => (
          <div key={toast.id} className="animate-in fade-in slide-in-from-bottom-4 duration-300">
            <Toast variant={toast.type} onClose={() => removeToast(toast.id)}>
              {toast.message}
            </Toast>
          </div>
        ))}
      </div>
    </PremiumLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}