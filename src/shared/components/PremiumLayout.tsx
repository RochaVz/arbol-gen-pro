import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar, Header, PageContainer } from './ui';
import type { SidebarItem } from './ui/SidebarV2';
import { SidebarProvider, useSidebarState } from './ui/SidebarContext';
import { Home, Users, TreePine, ImageIcon, Settings, LogOut, LogIn, Sun, Moon, HelpCircle } from 'lucide-react';
import { describeSyncStatus, useSyncStatus } from '../../shared/hooks/useSyncStatus';

interface PremiumLayoutProps {
  children: React.ReactNode;
  onLogout?: () => void;
  onLogin?: () => void;
  userEmail?: string | null;
}

export const PremiumLayout: React.FC<PremiumLayoutProps> = (props) => (
  <SidebarProvider>
    <PremiumLayoutInner {...props} />
  </SidebarProvider>
);

const PremiumLayoutInner: React.FC<PremiumLayoutProps> = ({ children, onLogout, onLogin, userEmail }) => {
  const { collapsed } = useSidebarState();
  const location = useLocation();
  const navigate = useNavigate();

  // Siempre inicia en modo papel claro cálido, salvo que el usuario elija oscuro
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('color-mode') === 'dark';
  });

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('color-mode', next ? 'dark' : 'light');
  };

  const currentPath = location.pathname;

  const sidebarItems: SidebarItem[] = [
    { id: '/', label: 'Inicio y Recuerdos', icon: <Home className="w-5 h-5" />, active: currentPath === '/', onClick: () => navigate('/') },
    { id: '/tree', label: 'Árbol Familiar', icon: <TreePine className="w-5 h-5" />, active: currentPath === '/tree', onClick: () => navigate('/tree') },
    { id: '/family', label: 'Mis Familiares', icon: <Users className="w-5 h-5" />, active: currentPath === '/family', onClick: () => navigate('/family') },
    { id: '/photos', label: 'Álbum de Fotos', icon: <ImageIcon className="w-5 h-5" />, active: currentPath === '/photos', onClick: () => navigate('/photos') },
    { id: '/settings', label: 'Ajustes', icon: <Settings className="w-5 h-5" />, active: currentPath === '/settings', onClick: () => navigate('/settings') },
    { id: '/help', label: 'Ayuda', icon: <HelpCircle className="w-5 h-5" />, active: currentPath === '/help', onClick: () => navigate('/help') },
  ];

  const pageTitle: Record<string, string> = {
    '/': 'Nuestro Libro Familiar',
    '/tree': 'Árbol Genealógico',
    '/family': 'Mis Familiares',
    '/photos': 'Álbum de Fotos',
    '/settings': 'Ajustes',
    '/help': 'Cómo usar este álbum',
    '/auth': 'Tu cuenta',
  };

  const title = currentPath.startsWith('/person')
    ? 'Historia del Familiar'
    : (pageTitle[currentPath] ?? 'Árbol Familiar');

  const syncStatus = useSyncStatus();

  const friendlyStatus = describeSyncStatus(
    syncStatus.status,
    syncStatus.counts,
    syncStatus.online,
    syncStatus.photoError
  );

  const footerContent = (
    <div className="space-y-2.5 no-print">
      {userEmail && (
        <div className="px-3 py-2 rounded-xl bg-parchment border border-border">
          <p className="text-xs font-medium text-fg-secondary truncate">{userEmail}</p>
        </div>
      )}
      {!userEmail && onLogin && (
        <button
          type="button"
          onClick={onLogin}
          className="w-full flex min-h-[44px] items-center gap-3 px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-50 rounded-xl transition-colors"
        >
          <LogIn className="w-5 h-5" />
          <span>Iniciar sesión y sincronizar</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => { if (!syncStatus.syncing) void syncStatus.syncNow(); }}
        disabled={syncStatus.syncing || !syncStatus.online}
        className="w-full text-left px-3 py-2.5 rounded-xl bg-parchment/70 border border-border text-xs disabled:cursor-not-allowed"
        aria-label={`${friendlyStatus.label}. ${friendlyStatus.detail}`}
      >
        <span className={`block font-semibold ${
          friendlyStatus.tone === 'danger'
            ? 'text-red-700'
            : friendlyStatus.tone === 'warning'
            ? 'text-amber-700'
            : friendlyStatus.tone === 'success'
            ? 'text-primary-700'
            : 'text-fg-secondary'
        }`}>
          {friendlyStatus.label}
        </span>
        <span className="block mt-0.5 text-fg-secondary">{friendlyStatus.detail}</span>
      </button>

      <button
        type="button"
        onClick={toggleDark}
        className="w-full flex min-h-[44px] items-center gap-3 px-3 py-2 text-sm font-medium text-fg-primary hover:bg-parchment rounded-xl transition-colors"
      >
        {darkMode ? <Sun className="w-5 h-5 text-amber-600" /> : <Moon className="w-5 h-5 text-fg-secondary" />}
        <span>{darkMode ? 'Fondo papel claro' : 'Fondo nocturno'}</span>
      </button>

      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex min-h-[44px] items-center gap-3 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 rounded-xl transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Salir de mi cuenta</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-bg-primary text-fg-primary">
      <div className="no-print">
        <Sidebar
          items={sidebarItems}
          footer={footerContent}
          logo={
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shrink-0 shadow-sm">
                <TreePine className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-fg-primary leading-tight">Árbol Familiar</h1>
                <p className="text-xs text-fg-secondary">Historia y Recuerdos</p>
              </div>
            </div>
          }
        />
      </div>

      <div
        className="min-w-0 hidden lg:block transition-all duration-200 ease-in-out print-container"
        style={{ marginLeft: collapsed ? '64px' : '256px' }}
      >
        <div className="no-print">
          <Header title={title} />
        </div>
        <main key={currentPath}>
          <PageContainer>{children}</PageContainer>
        </main>
      </div>

      <div className="lg:hidden print-container">
        <div className="no-print">
          <Header title={title} />
        </div>
        <main key={currentPath + '-mobile'}>
          <PageContainer>{children}</PageContainer>
        </main>
      </div>
    </div>
  );
};

PremiumLayout.displayName = 'PremiumLayout';