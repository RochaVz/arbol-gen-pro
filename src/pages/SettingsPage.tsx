import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonStore, useTreeStore } from '../store';
import { Button, Card, Modal } from '../shared/components/ui';
import { useToast } from '../shared/hooks/useToast';
import { Settings, Moon, Sun, Download, Share2, LogOut } from 'lucide-react';
import { supabase } from '../core/supabase';
import {
  analyzeBackupImport,
  downloadLocalBackup,
  importLocalBackup,
  mergeLocalBackup,
  readBackupFile,
  type ArbolBackup,
  type BackupImportSummary,
} from '../core/backup/dataBackup';
import { exportToGedcom, downloadText, type ExportBundle } from '../features/export/exportService';

function describeRelationshipIssues(issues: BackupImportSummary['replacementRelationshipIssues']): string {
  const counts = new Map<string, number>();
  for (const issue of issues) {
    const label = issue.reason.includes('cycle')
      ? 'ciclos genealógicos'
      : issue.reason.includes('duplicate')
        ? 'vínculos o identificadores duplicados'
        : issue.reason.includes('missing person')
          ? 'referencias a familiares ausentes o de otro árbol'
          : issue.reason.includes('invalid')
            ? 'registros o fechas inválidos'
            : 'relaciones incompletas';
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts, ([label, count]) => `${count} ${label}`).join(', ');
}

export function SettingsPage() {
  const navigate = useNavigate();
  const trees = useTreeStore((state) => state.trees);
  const activeTreeId = useTreeStore((state) => state.activeTreeId);
  const setActiveTreeId = useTreeStore((state) => state.setActiveTreeId);
  const treeLoad = useTreeStore((state) => state.load);
  const persons = usePersonStore((state) => state.persons);
  const relationships = usePersonStore((state) => state.relationships);
  const events = usePersonStore((state) => state.events);
  const personLoad = usePersonStore((state) => state.load);
  const load = async () => {
    await treeLoad();
    await personLoad();
  };
  const { addToast } = useToast();

  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem('color-mode');
    return stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [restoreBackup, setRestoreBackup] = useState<ArbolBackup | null>(null);
  const [restoreSummary, setRestoreSummary] = useState<BackupImportSummary | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [appVersion] = useState('1.0.0');

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('color-mode', next ? 'dark' : 'light');
    addToast(next ? 'Modo oscuro activado' : 'Modo claro activado', 'success');
  };

  const handleExportData = async () => {
    try {
      await downloadLocalBackup();
      addToast('Respaldo completo exportado correctamente', 'success');
    } catch (error) {
      addToast(`No se pudo exportar el respaldo: ${String(error)}`, 'error');
    }
  };

  const handleExportGedcom = () => {
    const activeTree = trees.find((tree) => tree.id === activeTreeId && !tree.deletedAt);
    if (!activeTree) {
      addToast('Selecciona un árbol antes de descargar GEDCOM.', 'warning');
      return;
    }
    const personsInTree = persons.filter((person) =>
      person.treeId === activeTree.id && !person.deletedAt
    );
    const relationshipsInTree = relationships.filter((relationship) =>
      relationship.treeId === activeTree.id && !relationship.deletedAt
    );
    const eventsInTree = events.filter((event) =>
      event.treeId === activeTree.id && !event.deletedAt
    );
    const bundle: ExportBundle = {
      tree: activeTree,
      persons: personsInTree,
      relationships: relationshipsInTree,
      events: eventsInTree,
      exportedAt: new Date().toISOString(),
    };
    downloadText(
      `arbol-gen-pro-${activeTree.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ged`,
      exportToGedcom(bundle),
      'application/vnd.gedcom'
    );
    addToast('Archivo GEDCOM descargado.', 'success');
  };

  const selectBackup = async (file?: File) => {
    if (!file) return;
    try {
      const backup = await readBackupFile(file);
      setRestoreBackup(backup);
      setRestoreSummary(await analyzeBackupImport(backup));
    } catch (error) {
      addToast(String(error instanceof Error ? error.message : error), 'error');
    }
  };

  const mergeData = async () => {
    if (!restoreBackup || restoreBusy) return;
    setRestoreBusy(true);
    try {
      await mergeLocalBackup(restoreBackup);
      setRestoreBackup(null);
      setRestoreSummary(null);
      await load();
      addToast('Respaldo combinado. Los datos locales existentes se conservaron.', 'success');
    } catch (error) {
      addToast(`No se pudo combinar el respaldo: ${String(error)}`, 'error');
    } finally {
      setRestoreBusy(false);
    }
  };

  const restoreData = async () => {
    if (!restoreBackup || restoreBusy) return;
    setRestoreBusy(true);
    try {
      await importLocalBackup(restoreBackup);
      setRestoreBackup(null);
      setRestoreSummary(null);
      await load();
      addToast('Respaldo restaurado correctamente.', 'success');
    } catch (error) {
      addToast(`No se pudo restaurar el respaldo: ${String(error)}`, 'error');
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) {
      addToast('La autenticación remota no está configurada.', 'warning');
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      addToast('No se pudo cerrar la sesión.', 'error');
      return;
    }
    addToast('Sesión cerrada. Tus datos locales se conservaron.', 'success');
    navigate('/');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-white flex items-center gap-2">
          <Settings className="w-8 h-8" />
          Configuración
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400 mt-2">
          Personaliza tu experiencia en Árbol Gen Pro
        </p>
      </div>

      {/* Appearance Section */}
      <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
        <div>
          <Card>
          <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Apariencia</h2>
          <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
            <div className="flex items-center gap-3">
              {darkMode ? (
                <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              ) : (
                <Sun className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              )}
              <div>
                <p className="font-medium text-neutral-900 dark:text-white">Modo oscuro</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  {darkMode ? 'Activado' : 'Desactivado'}
                </p>
              </div>
            </div>
            <button
              onClick={toggleDarkMode}
              className={`relative w-14 h-7 rounded-full transition-colors ${
                darkMode ? 'bg-green-600' : 'bg-neutral-300'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                  darkMode ? 'translate-x-7' : ''
                }`}
              />
            </button>
          </div>
</Card>
        </div>
      </section>

      {/* Active Tree Selection */}
      {trees.length > 1 && (
        <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Árbol Genealógico Activo</h2>
          </div>
          <Card>
            <div className="space-y-2">
              {trees.map((tree) => (
                <div
                  key={tree.id}
                  onClick={() => setActiveTreeId(tree.id)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                    activeTreeId === tree.id
                      ? 'border-green-600 bg-green-50 dark:bg-green-900 dark:border-green-500'
                      : 'border-neutral-200 dark:border-neutral-700 hover:border-green-300 dark:hover:border-green-700'
                  }`}
                >
                  <p className="font-medium text-neutral-900 dark:text-white">{tree.name}</p>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    {activeTreeId === tree.id && '✓ Activo'}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}

      {/* Data Management Section */}
      <Card>
        <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Gestión de Datos</h2>
        <div className="space-y-3">
          {/* Export */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
            <div className="flex items-center gap-3">
              <Download className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <div>
                <p className="font-medium text-neutral-900 dark:text-white">Exportar datos</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Descargar tu árbol genealógico como JSON
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => setExportModalOpen(true)}
              size="sm"
            >
              Exportar
            </Button>
          </div>

          <label className="flex items-center justify-between gap-4 p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800 cursor-pointer">
            <div>
              <p className="font-medium text-neutral-900 dark:text-white">Restaurar respaldo</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Reemplaza los datos locales con un respaldo validado
              </p>
            </div>
            <span className="px-3 py-2 rounded-lg bg-slate-100 text-sm font-medium">Seleccionar</span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                void selectBackup(file);
              }}
            />
          </label>

          {/* Share */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
            <div className="flex items-center gap-3">
              <Share2 className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <div>
                <p className="font-medium text-neutral-900 dark:text-white">Compartir árbol</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Crear o revocar una invitación para editar el árbol activo
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => navigate('/tree')}
              size="sm"
            >
              Abrir árbol
            </Button>
          </div>
        </div>
</section>
</Card>

      {/* Account Section */}
      <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
        <Card>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Cuenta</h2>
        <div className="space-y-3">
          {/* Logout */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800">
            <div className="flex items-center gap-3">
              <LogOut className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <div>
                <p className="font-medium text-neutral-900 dark:text-white">Cerrar sesión</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Salir de tu cuenta
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={handleLogout}
              size="sm"
            >
              Cerrar sesión
            </Button>
          </div>
        </div>
</Card>
      </section>

      {/* About Section */}
      <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-6">
        <Card>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-4">Acerca de</h2>
        <div className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          <div className="flex justify-between">
            <span>Versión</span>
            <span className="font-medium">{appVersion}</span>
          </div>
          <div className="flex justify-between">
            <span>Almacenamiento Local</span>
            <span className="font-medium">IndexedDB + LocalStorage</span>
          </div>
          <div className="flex justify-between">
            <span>Plataforma</span>
            <span className="font-medium">Web App (PWA)</span>
          </div>
        </div>
        </Card>
      </section>

      {/* Export Modal */}
      <Modal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Exportar Datos"
      >
        <div className="space-y-4">
          <p className="text-neutral-600 dark:text-neutral-400">
            Elige el formato de descarga.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="secondary"
              onClick={() => {
                handleExportGedcom();
                setExportModalOpen(false);
              }}
            >
              Descargar GEDCOM
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                handleExportData();
                setExportModalOpen(false);
              }}
            >
              Descargar respaldo JSON
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={restoreBackup !== null}
        onClose={() => { if (!restoreBusy) { setRestoreBackup(null); setRestoreSummary(null); } }}
        title="Recuperar respaldo"
      >
        <div className="space-y-4">
          {restoreSummary && (
            <div className="rounded-lg border border-border bg-parchment/40 p-4 text-sm space-y-1">
              <p><strong>{restoreSummary.backupEntities}</strong> registros vienen en el respaldo.</p>
              <p><strong>{restoreSummary.missingEntities}</strong> registros pueden agregarse.</p>
              <p><strong>{restoreSummary.conflictingEntities}</strong> registros coinciden con cambios locales diferentes.</p>
              {restoreSummary.photoBlobs > 0 && (
                <p><strong>{restoreSummary.photoBlobs}</strong> fotografías incluidas.</p>
              )}
              {restoreSummary.mergeRelationshipIssues.length > 0 && (
                <p role="alert" className="text-red-700 dark:text-red-300">
                  Combinar no está disponible: {describeRelationshipIssues(restoreSummary.mergeRelationshipIssues)}.
                  No se descartará ninguna relación automáticamente.
                </p>
              )}
              {restoreSummary.replacementRelationshipIssues.length > 0 && (
                <p role="alert" className="text-red-700 dark:text-red-300">
                  Reemplazar no está disponible: el respaldo contiene {describeRelationshipIssues(restoreSummary.replacementRelationshipIssues)}.
                </p>
              )}
            </div>
          )}
          <p className="text-neutral-700">
            Combinar conserva los datos locales actuales y agrega únicamente lo que falta.
            Reemplazar elimina los datos locales actuales antes de restaurar.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="primary"
              fullWidth
              isLoading={restoreBusy}
              disabled={restoreSummary ? restoreSummary.mergeRelationshipIssues.length > 0 : false}
              onClick={() => void mergeData()}
            >
              Combinar y conservar
            </Button>
            <Button
              variant="danger"
              fullWidth
              isLoading={restoreBusy}
              disabled={restoreSummary ? restoreSummary.replacementRelationshipIssues.length > 0 : false}
              onClick={() => void restoreData()}
            >
              Reemplazar datos locales
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
