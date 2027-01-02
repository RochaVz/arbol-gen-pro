import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonStore, useTreeStore } from '../store';
import { HeirloomTree } from '../features/family-tree/components/HeirloomTree';
import { TreeSharing } from '../features/family-tree/components/TreeSharing';
import { usePersonPhotoUrls } from '../features/photo/hooks/usePersonPhotoUrls';
import { Button } from '../shared/components/ui';
import ErrorBoundary from '../shared/components/ErrorBoundary';
import { Plus, Search } from 'lucide-react';

export function TreePage() {
  const navigate = useNavigate();
  const persons = usePersonStore((state) => state.persons);
  const relationships = usePersonStore((state) => state.relationships);
  const photos = usePersonStore((state) => state.photos);
  const personPhotoUrls = usePersonStore((state) => state.personPhotoUrls);
  const activeTreeId = useTreeStore((state) => state.activeTreeId);
  const trees = useTreeStore((state) => state.trees);
  const [searchTerm, setSearchTerm] = React.useState('');
  const resolvedPhotos = usePersonPhotoUrls(photos, activeTreeId ?? '', personPhotoUrls);

  const activeTree = React.useMemo(
    () =>
      trees.find((t) => t.id === activeTreeId && !t.deletedAt) ??
      trees.find((t) => !t.deletedAt),
    [trees, activeTreeId]
  );

  const personsInTree = React.useMemo(() => {
    const base = activeTreeId
      ? persons.filter((p) => p.treeId === activeTreeId && !p.deletedAt)
      : persons.filter((p) => !p.deletedAt);

    if (!searchTerm.trim()) return base;
    const term = searchTerm.toLowerCase();
    return base.filter((p) =>
      `${p.firstName} ${p.lastName || ''}`.toLowerCase().includes(term)
    );
  }, [persons, activeTreeId, searchTerm]);

  const filteredRelationships = React.useMemo(() => {
    const base = activeTreeId
      ? relationships.filter((r) => r.treeId === activeTreeId && !r.deletedAt)
      : relationships.filter((r) => !r.deletedAt);

    return base.filter(
      (r) =>
        personsInTree.some((p) => p.id === (r.person1Id ?? r.personId)) &&
        personsInTree.some((p) => p.id === (r.person2Id ?? r.relativeId))
    );
  }, [relationships, activeTreeId, personsInTree]);

  const treeCenterId = personsInTree[0]?.id;

  if (persons.filter((p) => !p.deletedAt).length === 0) {
    return (
      <div>
        {activeTree && <TreeSharing key={activeTree.id} treeId={activeTree.id} />}
        {resolvedPhotos.failedIds.length > 0 && <p role="alert" className="px-4 py-2 text-red-700">No se pudieron cargar algunas fotos. Comprueba tu conexión y acceso.</p>}
        <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
          <p className="text-fg-secondary text-lg">
            Aún no hay familiares registrados en este álbum.
          </p>
          <Button onClick={() => navigate('/')} variant="primary" icon={<Plus className="w-5 h-5" />}>
            Comenzar mi árbol familiar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-[calc(100vh-9rem)] rounded-2xl overflow-hidden border border-border bg-bg-primary">
        {/* Buscador y botón simple (no se imprimen) */}
        <div className="px-4 py-3 bg-bg-card border-b border-border flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-fg-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar un familiar por nombre..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-bg-primary text-fg-primary text-sm focus:outline-none focus:border-accent-500"
            />
          </div>

          {treeCenterId && (
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate(`/person/${treeCenterId}`)}
              icon={<Plus className="w-4 h-4" />}
            >
              Agregar familiar o recuerdo
            </Button>
          )}
        </div>

        {activeTree && <TreeSharing key={activeTree.id} treeId={activeTree.id} />}

        <div className="flex-1">
          {personsInTree.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <p className="text-fg-secondary text-base">
                No encontramos a nadie con ese nombre.
              </p>
              <Button variant="secondary" onClick={() => setSearchTerm('')}>
                Mostrar todo el árbol
              </Button>
            </div>
          ) : (
            <HeirloomTree
              treeName={activeTree?.name || 'Nuestra Familia'}
              persons={personsInTree}
              relationships={filteredRelationships}
              photos={resolvedPhotos.urls}
              treeCenterId={treeCenterId}
              onSelectPerson={(personId) => navigate(`/person/${personId}`)}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}