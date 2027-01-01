import { useMemo, useState } from 'react';
import type { Person, Photo } from '../../core/db/schema';
import { Button } from '../../shared/components/ui';
import { usePhotoUrls } from '../photo/hooks/usePhotoUrls';

export interface PersonProfilePageProps {
  personId: string;
  firstName: string;
  secondName?: string;
  lastName?: string;
  nickname?: string;
  occupation?: string;
  characteristics?: string;
  hobbies?: string;
  biography?: string;
  notes?: string;
  birthDate?: string;
  deathDate?: string;
  lifeStatus: string;
  photoUrl?: string;
  gallery: Array<{ id: string; url: string }>;
  photos: Photo[];
  parents: Person[];
  familyChildren: Person[];
  partners: Person[];
  events: Array<{ id: string; title: string; date?: string }>;
  onSelectPerson: (id: string) => void;
  onBack: () => void;
  onAddPhoto: () => void;
  onAddParent: () => void;
  onAddSibling: () => void;
  onLinkUncle: () => void;
  onLinkCousin: () => void;
  onAddChild: () => void;
  onAddPartner: () => void;
  onAddEvent: () => void;
  onEdit: () => void;
  derivedKinships?: Array<{ personId: string; label: string }>;
  derivedPersons?: Person[];
}

export function PersonProfilePage({
  personId,
  firstName,
  secondName,
  lastName,
  nickname,
  occupation,
  characteristics,
  hobbies,
  biography,
  notes,
  birthDate,
  deathDate,
  lifeStatus,
  photoUrl,
  gallery,
  photos,
  parents,
  familyChildren,
  partners,
  events,
  onSelectPerson,
  onBack,
  onAddPhoto,
  onAddParent,
  onAddSibling,
  onLinkUncle,
  onLinkCousin,
  onAddChild,
  onAddPartner,
  onAddEvent,
  onEdit,
  derivedKinships = [],
  derivedPersons = [],
}: PersonProfilePageProps) {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const selectedPhotos = useMemo(() => photos.filter((photo) => photo.id === selectedPhotoId), [photos, selectedPhotoId]);
  const original = usePhotoUrls(selectedPhotos, 'original');
  const selectedPhotoUrl = selectedPhotoId ? original.urls[selectedPhotoId] : undefined;

  const initials =
    `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase() || '?';

  const isLiving = lifeStatus === 'living' || lifeStatus === 'alive';
  const isDeceased = lifeStatus === 'deceased';

  const lifeLabel = isLiving
    ? 'Con vida'
    : isDeceased
    ? 'En nuestro recuerdo'
    : 'Fecha por confirmar';

  const lifeDatesText = `${birthDate || 'Nacimiento sin registrar'} — ${
    isLiving ? 'Presente' : deathDate || 'Sin fecha'
  }`;

  const renderRelativeButton = (relative: Person) => (
    <button
      key={relative.id}
      type="button"
      onClick={() => onSelectPerson(relative.id)}
      className="w-full flex items-center justify-between text-left px-4 py-3 rounded-xl bg-parchment/60 hover:bg-parchment border border-border hover:border-accent-500 transition-colors text-base font-medium text-fg-primary"
    >
      <span>
        {relative.firstName} {relative.lastName || ''}
      </span>
      <span className="text-sm text-fg-secondary">Ver historia →</span>
    </button>
  );

  const hasFamily =
    parents.length > 0 || partners.length > 0 || familyChildren.length > 0 || derivedKinships.length > 0;

  return (
    <div
      data-person-id={personId}
      className="min-h-screen bg-bg-primary text-fg-primary p-4 sm:p-6 space-y-6"
    >
      {/* Cabecera tipo retrato de álbum */}
      <div className="bg-bg-card rounded-2xl border-2 border-border shadow-sm overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="shrink-0 mx-auto sm:mx-0">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={`${firstName} ${lastName || ''}`}
                  className="w-[132px] h-[132px] rounded-full object-cover ring-4 ring-parchment border-2 border-accent-500/50 shadow-md"
                />
              ) : (
                <div className="w-[132px] h-[132px] rounded-full bg-parchment text-wood font-serif-titles text-4xl font-bold flex items-center justify-center ring-4 ring-bg-primary border-2 border-border shadow-md">
                  {initials}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <p className="text-xs uppercase tracking-widest text-wood font-semibold mb-1">
                Historia Familiar
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold font-serif-titles text-fg-primary leading-tight">
                {[firstName, secondName, lastName].filter(Boolean).join(' ')}
              </h1>
              {nickname && (
                <p className="text-base font-serif-content italic text-wood mt-1">
                  Conocido como “{nickname}”
                </p>
              )}
              <p className="text-lg font-serif-content text-fg-secondary mt-2">
                {lifeDatesText}
              </p>
              <span className="inline-block mt-3 px-3 py-1 text-sm font-medium rounded-full bg-parchment border border-border text-fg-primary">
                {lifeLabel}
              </span>
            </div>

            <div className="flex flex-wrap justify-center sm:justify-end gap-2 self-center sm:self-start no-print">
              <Button size="md" variant="secondary" onClick={onEdit}>
                ✏️ Editar ficha
              </Button>
              <Button size="md" variant="secondary" onClick={() => window.print()}>
                🖨️ Imprimir ficha
              </Button>
              <Button size="md" variant="secondary" onClick={onBack}>
                🌳 Volver al árbol
              </Button>
            </div>
          </div>

          {/* Botones grandes y claros */}
          <div className="mt-6 pt-6 border-t border-border flex flex-wrap gap-3 no-print">
            <Button size="md" variant="primary" onClick={onAddParent}>
              + Agregar papá o mamá
            </Button>
            <Button size="md" variant="primary" onClick={onAddSibling}>
              + Agregar hermano o hermana
            </Button>
            {parents.length > 0 && (
              <Button size="md" variant="secondary" onClick={onLinkUncle}>
                Vincular tío o tía existente
              </Button>
            )}
            {derivedKinships.some(({ label }) => label === 'tío/tía') && (
              <Button size="md" variant="secondary" onClick={onLinkCousin}>
                Vincular primo o prima existente
              </Button>
            )}
            <Button size="md" variant="primary" onClick={onAddChild}>
              + Agregar hijo o hija
            </Button>
            <Button size="md" variant="primary" onClick={onAddPartner}>
              + Agregar esposo(a) o pareja
            </Button>
            <Button size="md" variant="secondary" onClick={onAddEvent}>
              📅 Guardar fecha o recuerdo
            </Button>
            <Button size="md" variant="secondary" onClick={onAddPhoto}>
              📷 Guardar fotografía
            </Button>
          </div>
        </div>
      </div>

      {/* Secciones principales */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Fechas y Datos */}
        <div className="bg-bg-card rounded-2xl border border-border shadow-sm p-6">
          <h2 className="text-xl font-bold font-serif-titles text-fg-primary mb-4 pb-2 border-b border-border-light">
            Fechas y Datos
          </h2>
          <div className="space-y-4 text-base">
            <div>
              <p className="text-sm text-fg-secondary">Nombre completo</p>
              <p className="font-semibold text-fg-primary">
                {[firstName, secondName, lastName].filter(Boolean).join(' ')}
              </p>
            </div>
            {nickname && (
              <div>
                <p className="text-sm text-fg-secondary">Apodo</p>
                <p className="font-semibold text-fg-primary">{nickname}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-fg-secondary">Fecha de nacimiento</p>
              <p className="font-semibold text-fg-primary">
                {birthDate || 'Aún no registrada'}
              </p>
            </div>
            {isDeceased && (
              <div>
                <p className="text-sm text-fg-secondary">Fecha de partida</p>
                <p className="font-semibold text-fg-primary">
                  {deathDate || 'Aún no registrada'}
                </p>
              </div>
            )}
            <div>
              <p className="text-sm text-fg-secondary">Estado</p>
              <p className="font-semibold text-fg-primary">{lifeLabel}</p>
            </div>
            {occupation && (
              <div>
                <p className="text-sm text-fg-secondary">Profesión u oficio</p>
                <p className="font-semibold text-fg-primary">{occupation}</p>
              </div>
            )}
            {characteristics && (
              <div>
                <p className="text-sm text-fg-secondary">Cualidad principal</p>
                <p className="font-semibold text-fg-primary">{characteristics}</p>
              </div>
            )}
            {hobbies && (
              <div>
                <p className="text-sm text-fg-secondary">Pasatiempos</p>
                <p className="font-semibold text-fg-primary">{hobbies}</p>
              </div>
            )}
            {biography && (
              <div>
                <p className="text-sm text-fg-secondary">Biografía</p>
                <p className="text-fg-primary">{biography}</p>
              </div>
            )}
            {notes && (
              <div>
                <p className="text-sm text-fg-secondary">Notas familiares</p>
                <p className="text-fg-primary">{notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Antepasados y Descendencia */}
        <div className="bg-bg-card rounded-2xl border border-border shadow-sm p-6">
          <h2 className="text-xl font-bold font-serif-titles text-fg-primary mb-4 pb-2 border-b border-border-light">
            Su Familia Cercana
          </h2>
          {!hasFamily ? (
            <p className="text-base text-fg-secondary">
              Todavía no hay familiares vinculados a {firstName}. Usa los botones de arriba para agregarlos.
            </p>
          ) : (
            <div className="space-y-5">
              {parents.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-wood mb-2">
                    Sus Padres (Antepasados)
                  </h3>
                  <div className="space-y-2">
                    {parents.map(renderRelativeButton)}
                  </div>
                </div>
              )}

              {partners.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-wood mb-2">
                    Esposo(a) o Pareja
                  </h3>
                  <div className="space-y-2">
                    {partners.map(renderRelativeButton)}
                  </div>
                </div>
              )}

              {familyChildren.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-wood mb-2">
                    Sus Hijos (Descendencia)
                  </h3>
                  <div className="space-y-2">
                    {familyChildren.map(renderRelativeButton)}
                  </div>
                </div>
              )}
              {derivedKinships.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-wood mb-2">
                    Familia extendida
                  </h3>
                  <div className="space-y-2">
                    {derivedKinships.map(({ personId: derivedId, label }) => {
                      const relative = derivedPersons.find((candidate) => candidate.id === derivedId);
                      if (!relative) return null;
                      return (
                        <button
                          key={derivedId}
                          type="button"
                          onClick={() => onSelectPerson(derivedId)}
                          className="w-full flex items-center justify-between text-left px-4 py-3 rounded-xl bg-parchment/60 hover:bg-parchment border border-border hover:border-accent-500 transition-colors"
                        >
                          <span>
                            <span className="block font-medium text-fg-primary">
                              {relative.firstName} {relative.lastName || ''}
                            </span>
                            <span className="block text-sm text-fg-secondary">{label}</span>
                          </span>
                          <span className="text-sm text-fg-secondary">Ver historia →</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Línea de tiempo de recuerdos */}
        <div className="bg-bg-card rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border-light">
            <h2 className="text-xl font-bold font-serif-titles text-fg-primary">
              Momentos Importantes
            </h2>
            <Button size="sm" variant="secondary" onClick={onAddEvent} className="no-print">
              + Agregar
            </Button>
          </div>
          <div className="space-y-4 border-l-2 border-accent-500/50 pl-4">
            {birthDate && (
              <div>
                <p className="text-sm font-medium text-wood">{birthDate}</p>
                <p className="text-base font-semibold text-fg-primary">
                  🎂 Nacimiento de {firstName}
                </p>
              </div>
            )}
            {events.map((ev) => (
              <div key={ev.id}>
                {ev.date && (
                  <p className="text-sm font-medium text-wood">{ev.date}</p>
                )}
                <p className="text-base font-semibold text-fg-primary">
                  ✨ {ev.title}
                </p>
              </div>
            ))}
            {isDeceased && deathDate && (
              <div>
                <p className="text-sm font-medium text-wood">{deathDate}</p>
                <p className="text-base font-semibold text-fg-primary">
                  🕯️ Partida y recuerdo eterno
                </p>
              </div>
            )}
            {!birthDate && events.length === 0 && !isDeceased && (
              <p className="text-base text-fg-secondary">
                Guarda aquí fechas especiales como bodas, viajes o cumpleaños importantes.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Álbum de fotografías */}
      <div className="bg-bg-card rounded-2xl border border-border shadow-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-2 border-b border-border-light">
          <h2 className="text-xl font-bold font-serif-titles text-fg-primary">
            Álbum de {firstName}
          </h2>
          <Button size="md" variant="secondary" onClick={onAddPhoto} className="no-print">
            📷 Agregar fotografía
          </Button>
        </div>

        {gallery.length === 0 ? (
          <p className="text-base text-fg-secondary">
            Todavía no hay fotografías guardadas. Agrega un retrato o recuerdo de {firstName}.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {gallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedPhotoId(item.id)}
                className="group aspect-square rounded-xl overflow-hidden border-2 border-border bg-parchment p-1.5 hover:border-accent-500 transition shadow-sm"
              >
                <img
                  src={item.url}
                  alt={`Fotografía de ${firstName}`}
                  className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ventana emergente para ver la foto grande */}
      {selectedPhotoId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 no-print"
          onClick={() => setSelectedPhotoId(null)}
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-bg-card p-3 rounded-2xl overflow-hidden shadow-2xl border-2 border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPhotoId(null)}
              className="absolute top-4 right-4 bg-black/70 text-white rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-black"
            >
              ✕ Cerrar
            </button>
            {selectedPhotoUrl ? (
              <img src={selectedPhotoUrl} alt={`Fotografía de ${firstName}`} className="max-h-[82vh] w-auto object-contain rounded-xl" />
            ) : original.failedIds.includes(selectedPhotoId) ? (
              <p role="alert" className="p-8">No se pudo cargar la fotografía original. Comprueba tu conexión y acceso.</p>
            ) : (
              <p className="p-8" role="status">Cargando fotografía…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}