import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../core/db';
import { supabase } from '../core/supabase';
import { pullChanges, pullTreeSnapshot, setPullCursor } from '../core/sync/pullClient';
import { usePersonStore, useTreeStore } from '../store';
import { sharedPhotosEnabled } from '../features/photo/config';
import {
  acceptTreeShareLink,
  INVITATION_TOKEN_KEY,
  INVITATION_TREE_KEY,
} from '../features/family-tree/services/treeSharing';

export function InvitationPage() {
  const navigate = useNavigate();
  const fragmentToken = new URLSearchParams(window.location.hash.slice(1)).get('token');
  const [token, setToken] = useState(() => fragmentToken || sessionStorage.getItem(INVITATION_TOKEN_KEY));
  const [joinedTree, setJoinedTree] = useState(() => fragmentToken ? null : sessionStorage.getItem(INVITATION_TREE_KEY));
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(!!supabase);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => supabase ? '' : 'La sincronización remota no está configurada.');
  const treeLoad = useTreeStore((state) => state.load);
  const personLoad = usePersonStore((state) => state.load);
  const setActiveTreeId = useTreeStore((state) => state.setActiveTreeId);

  useEffect(() => {
    if (fragmentToken) {
      sessionStorage.setItem(INVITATION_TOKEN_KEY, fragmentToken);
      sessionStorage.removeItem(INVITATION_TREE_KEY);
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
    }
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError('No se pudo comprobar la sesión. Inténtalo de nuevo.');
      else setSignedIn(!!data.session);
      setChecking(false);
    }).catch(() => {
      if (active) {
        setError('No se pudo comprobar la sesión. Inténtalo de nuevo.');
        setChecking(false);
      }
    });
    return () => { active = false; };
  }, [fragmentToken]);

  const join = async () => {
    setBusy(true);
    setError('');
    try {
      let treeId = joinedTree;
      if (!treeId) {
        if (!token) throw new Error('Abre nuevamente el enlace de invitación.');
        treeId = await acceptTreeShareLink(token);
        sessionStorage.setItem(INVITATION_TREE_KEY, treeId);
        sessionStorage.removeItem(INVITATION_TOKEN_KEY);
        setJoinedTree(treeId);
        setToken(null);
      }
      const snapshot = await pullTreeSnapshot(treeId);
      if (!snapshot.ok) throw new Error(snapshot.message || 'No se pudo descargar el árbol.');
      setPullCursor(0, treeId);
      const result = await pullChanges(treeId);
      if (!result.ok) throw new Error(result.message || 'No se pudieron sincronizar los cambios.');
      const tree = await db.trees.get(treeId);
      if (!tree || tree.deletedAt) throw new Error('No se pudo cargar el árbol compartido.');
      await treeLoad();
      await personLoad();
      const state = useTreeStore.getState();
      if (usePersonStore.getState().error || !state.trees.some((item) => item.id === treeId)) {
        throw new Error('El árbol se descargó, pero no se pudo abrir. Inténtalo nuevamente.');
      }
      setActiveTreeId(treeId);
      sessionStorage.removeItem(INVITATION_TREE_KEY);
      navigate('/tree', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo abrir la invitación.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-xl mx-auto p-6 rounded-2xl bg-bg-card border border-border space-y-4">
      <h1 className="text-2xl font-bold text-fg-primary">Invitación a un árbol familiar</h1>
      <p className="text-fg-secondary">Al unirte podrás ver y editar el árbol compartido. Los cambios se sincronizan cuando hay conexión.</p>
      <p className="text-sm text-fg-secondary">Los datos descargados permanecerán en este dispositivo. {sharedPhotosEnabled()
        ? 'Las fotografías compartidas pueden verse y descargarse cuando estén sincronizadas.'
        : 'Por ahora las fotografías no se comparten mediante la invitación.'}</p>
      {checking ? <p>Comprobando sesión…</p> : !token && !joinedTree ? (
        <p role="alert">No encontramos la invitación. Abre de nuevo el enlace recibido.</p>
      ) : !signedIn ? (
        <div className="space-y-3">
          <p>Inicia sesión o crea una cuenta para aceptar la invitación.</p>
          <button type="button" onClick={() => navigate('/auth')} className="px-4 py-2 rounded-xl bg-primary-600 text-white">Iniciar sesión</button>
          <p className="text-sm text-fg-secondary">Si confirmas tu cuenta en otra pestaña, vuelve a abrir el enlace de WhatsApp.</p>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => void join()}
          className="px-4 py-2 rounded-xl bg-primary-600 text-white disabled:opacity-50">
          {busy ? 'Cargando árbol…' : joinedTree ? 'Reintentar descarga' : 'Aceptar invitación'}
        </button>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
  );
}
