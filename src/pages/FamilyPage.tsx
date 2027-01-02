import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonStore, useTreeStore } from '../store';
import { Input, Button, Badge, Avatar, Card } from '../shared/components/ui';
import { EmptyState } from '../shared/components/EmptyState';
import { Search, Plus, Users } from 'lucide-react';
import { usePersonPhotoUrls } from '../features/photo/hooks/usePersonPhotoUrls';

export function getPersonPhotoUrl(
  personPhotoUrls: Record<string, string>,
  personId: string
): string | undefined {
  return personPhotoUrls[personId];
}

export function FamilyPage() {
  const navigate = useNavigate();
  const persons = usePersonStore((state) => state.persons);
  const relationships = usePersonStore((state) => state.relationships);
  const photos = usePersonStore((state) => state.photos);
  const personPhotoUrls = usePersonStore((state) => state.personPhotoUrls);
  const activeTreeId = useTreeStore((state) => state.activeTreeId);
  const resolvedPhotos = usePersonPhotoUrls(photos, activeTreeId ?? '', personPhotoUrls);
  const [search, setSearch] = useState('');
  const [lifeStatusFilter, setLifeStatusFilter] = useState<'all' | 'alive' | 'deceased'>('all');
  const [generationFilter, setGenerationFilter] = useState<'all' | number>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');

  const personsInTree = useMemo(
    () => activeTreeId
      ? persons.filter((p) => p.treeId === activeTreeId && !p.deletedAt)
      : persons.filter((p) => !p.deletedAt),
    [persons, activeTreeId]
  );

  const calculateGenerations = (): Record<string, number> => {
    const gen: Record<string, number> = {};
    const visited = new Set<string>();
    const rootPersons = personsInTree.filter((p) => {
      const hasParents = relationships.some(
        (r) => r.person2Id === p.id && r.type === 'parent'
      );
      return !hasParents;
    });
    const queue: [string, number][] = rootPersons.map((p) => [p.id, 0]);
    while (queue.length > 0) {
      const [personId, level] = queue.shift()!;
      if (visited.has(personId)) continue;
      visited.add(personId);
      gen[personId] = level;
      relationships
        .filter((r) => r.person1Id === personId && r.type === 'parent')
        .forEach((r) => {
          if (r.person2Id && !visited.has(r.person2Id)) {
            queue.push([r.person2Id, level + 1]);
          }
        });
    }
    return gen;
  };

  const generations = useMemo(() => calculateGenerations(), [personsInTree, relationships]);

  const filteredPersons = useMemo(() => {
    return personsInTree.filter((p) => {
      const matchesSearch = !search || [p.firstName, p.lastName].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase());
      const matchesStatus = lifeStatusFilter === 'all' || p.lifeStatus === lifeStatusFilter;
      const matchesGen = generationFilter === 'all' || generations[p.id] === generationFilter;
      return matchesSearch && matchesStatus && matchesGen;
    });
  }, [personsInTree, search, lifeStatusFilter, generationFilter, generations]);

  const uniqueGenerations = useMemo(
    () => Array.from(new Set(Object.values(generations))).sort((a, b) => a - b),
    [generations]
  );

  const getPhotoUrl = (personId: string) => {
    return getPersonPhotoUrl(resolvedPhotos.urls, personId);
  };

  if (personsInTree.length === 0) {
    return (
      <EmptyState
        icon={<Users className="w-16 h-16" />}
        title="Mi Familia está vacía"
        description="Comienza creando un árbol genealógico y agregando miembros de tu familia."
        action={<Button variant="primary" onClick={() => navigate('/')}>Crear Árbol</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      {resolvedPhotos.failedIds.length > 0 && <p role="alert" className="text-red-700">No se pudieron cargar algunas fotos. Comprueba tu conexión y acceso.</p>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Mi Familia</h1>
          <p className="text-neutral-600 dark:text-neutral-400">{personsInTree.length} miembros registrados</p>
        </div>
        <Button variant="primary" icon={<Plus className="w-5 h-5" />} onClick={() => navigate('/tree')}>
          Agregar Familiar
        </Button>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
            <Input placeholder="Buscar familia..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <select value={lifeStatusFilter} onChange={(e) => setLifeStatusFilter(e.target.value as 'all' | 'alive' | 'deceased')} className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm font-medium">
            <option value="all">Todos</option>
            <option value="alive">Vivos</option>
            <option value="deceased">Fallecidos</option>
          </select>
          <select value={generationFilter} onChange={(e) => setGenerationFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value))} className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm font-medium">
            <option value="all">Todas las generaciones</option>
            {uniqueGenerations.map((gen) => (
              <option key={gen} value={gen}>Generación {gen + 1}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <button onClick={() => setViewMode('grid')} className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'grid' ? 'bg-green-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700'}`}>Grid</button>
            <button onClick={() => setViewMode('list')} className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${viewMode === 'list' ? 'bg-green-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700'}`}>Lista</button>
          </div>
        </div>
        {filteredPersons.length === 0 && personsInTree.length > 0 && (
          <div className="text-center py-8">
            <p className="text-neutral-500 dark:text-neutral-400">No se encontraron miembros que coincidan con los filtros</p>
          </div>
        )}
      </div>
      {/* Grid View */}
      {viewMode === 'grid' && filteredPersons.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredPersons.map((person) => {
            const photoUrl = getPhotoUrl(person.id);
            const gen = generations[person.id] ?? 0;
            const isDeceased = person.lifeStatus === 'deceased';

            return (
              <div key={person.id} onClick={() => navigate(`/person/${person.id}`)} className="group cursor-pointer">
                <Card hoverable elevation="sm" className="border-neutral-200 dark:border-neutral-800 hover:border-primary-200 dark:hover:border-primary-800 transition-all duration-300">
                  <div className="aspect-square bg-gradient-to-br from-primary-50 to-primary-100 dark:from-neutral-800 dark:to-neutral-900 flex items-center justify-center overflow-hidden mb-4">
                    {photoUrl ? (
                      <img src={photoUrl} alt={`${person.firstName} ${person.lastName}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <Avatar name={`${person.firstName} ${person.lastName || ''}`} deceased={isDeceased} size="lg" className="w-full h-full" />
                    )}
                  </div>
                  <div className="px-4 pb-4">
                    <h3 className="font-bold text-neutral-900 dark:text-white leading-tight">{person.firstName} {person.lastName || ''}</h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">Generación {gen + 1}</p>
                    <Badge variant={isDeceased ? 'secondary' : 'success'} size="sm">{isDeceased ? 'Fallecido' : 'Vivo'}</Badge>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
      {/* List View */}
      {viewMode === 'list' && filteredPersons.length > 0 && (
        <div className="space-y-3">
          {filteredPersons.map((person) => {
            const gen = generations[person.id] ?? 0;
            const isDeceased = person.lifeStatus === 'deceased';

            return (
              <div key={person.id} onClick={() => navigate(`/person/${person.id}`)} className="group cursor-pointer">
                <Card hoverable elevation="sm" className="border-neutral-200 dark:border-neutral-800 hover:border-primary-200 dark:hover:border-primary-800 transition-all duration-300">
                  <div className="px-4 py-3 flex items-center gap-4">
                    <div className="flex-shrink-0">
                      <Avatar name={`${person.firstName} ${person.lastName || ''}`} deceased={isDeceased} size="md" className="w-12 h-12" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-neutral-900 dark:text-white leading-tight">{person.firstName} {person.lastName || ''}</h3>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">Gen {gen + 1}</span>
                        <Badge variant={isDeceased ? 'secondary' : 'success'} size="sm">{isDeceased ? 'Fallecido' : 'Vivo'}</Badge>
                      </div>
                    </div>
                    <div className="text-neutral-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">›</div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {filteredPersons.length === 0 && personsInTree.length > 0 && (
        <div className="text-center py-12">
          <EmptyState
            icon={<Users className="w-16 h-16 text-neutral-400" />}
            title="No se encontraron miembros"
            description="Prueba con otros filtros o busca por nombre."
          />
        </div>
      )}

    </div>
  );
}