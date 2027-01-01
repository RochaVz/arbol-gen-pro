import { useState } from 'react';
import { createTreeShareLink, revokeTreeShareLink } from '../services/treeSharing';
import { sharedPhotosEnabled } from '../../photo/config';

export function TreeSharing({ treeId }: { treeId: string }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const createLink = async () => {
    if (!window.confirm('Crear un enlace nuevo invalida el enlace anterior. Los familiares que ya se unieron conservarán su acceso. ¿Continuar?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    setLink('');
    try {
      setLink(await createTreeShareLink(treeId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear el enlace.');
    } finally {
      setBusy(false);
    }
  };

  const revokeLink = async () => {
    if (!window.confirm('Se impedirá que nuevas personas usen el enlace. Los familiares que ya se unieron conservarán su acceso. ¿Continuar?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    setLink('');
    try {
      await revokeTreeShareLink(treeId);
      setLink('');
      setMessage('Enlace revocado. Los colaboradores existentes conservan su acceso.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo revocar el enlace.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMessage('Enlace copiado.');
      setError('');
    } catch {
      setError('No se pudo copiar. Selecciona y copia el enlace manualmente.');
    }
  };

  return (
    <div className="px-4 py-3 bg-bg-card border-b border-border no-print">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="px-4 py-2 rounded-xl border border-border bg-bg-primary text-fg-primary font-semibold">
        Compartir para colaborar
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm text-fg-secondary">
          <p>Quien tenga el enlace e inicie sesión podrá editar el árbol y reenviar la invitación. El enlace no vence hasta que lo revoques.</p>
          <p>Solo el propietario puede crear o revocar enlaces. Antes de compartir, sincroniza el árbol.</p>
          <p>{sharedPhotosEnabled()
            ? 'Al sincronizar, las fotografías de este árbol se comparten con sus miembros. Los originales pueden conservar metadatos y descargarse.'
            : 'Por ahora las fotografías permanecen en cada dispositivo y no se comparten mediante la invitación.'}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !treeId} onClick={() => void createLink()}
              className="px-4 py-2 rounded-xl bg-primary-600 text-white disabled:opacity-50">Crear enlace</button>
            <button type="button" disabled={busy || !treeId} onClick={() => void revokeLink()}
              className="px-4 py-2 rounded-xl border border-border disabled:opacity-50">Revocar enlace</button>
          </div>
          {link && (
            <div className="space-y-2">
              <label className="block">
                Enlace de invitación
                <input readOnly value={link} onFocus={(event) => event.currentTarget.select()}
                  className="block w-full mt-1 p-2 rounded-lg border border-border bg-bg-primary text-fg-primary" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void copyLink()} className="px-4 py-2 rounded-xl border border-border">Copiar enlace</button>
                <a href={`https://wa.me/?text=${encodeURIComponent(`Te invito a colaborar en nuestro árbol familiar: ${link}`)}`}
                  target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl bg-green-700 text-white">Enviar por WhatsApp</a>
              </div>
            </div>
          )}
          {message && <p role="status">{message}</p>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
