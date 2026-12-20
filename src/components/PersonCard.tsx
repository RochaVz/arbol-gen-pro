import React from 'react';
import type { Person } from '../core/db/schema';

export interface PersonCardProps {
  person: Person;
  photoUrl?: string;
  branch?: 'paternal' | 'maternal' | 'self' | 'spouse';
  onSelect?: (personId: string) => void;
  onAddChild?: () => void;
  onAddSpouse?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showSyncIndicator?: boolean;
  syncStatus?: 'synced' | 'pending' | 'conflict';
}

const BRANCH_TOP_COLORS: Record<'paternal' | 'maternal' | 'self' | 'spouse', string> = {
  paternal: '#3B82F6',
  maternal: '#10B981',
  self: '#F59E0B',
  spouse: '#8B5CF6',
};

export const PersonCard: React.FC<PersonCardProps> = React.memo(
  ({
    person,
    photoUrl,
    branch,
    onSelect,
    onAddChild,
    onAddSpouse,
    size = 'md',
    showSyncIndicator,
    syncStatus,
  }) => {
    const lifeText = formatLifeDates(person);
    const topColor = branch ? BRANCH_TOP_COLORS[branch] : undefined;

    const initials =
      `${person.firstName?.[0] ?? ''}${person.lastName?.[0] ?? ''}`.toUpperCase() || '?';

    const handleSelect = () => {
      if (person.id) {
        onSelect?.(person.id);
      }
    };

    const showAddActions = (size === 'md' || size === 'lg') && (onAddChild || onAddSpouse);
    const paddingClass = size === 'sm' ? 'p-2.5' : size === 'md' ? 'p-3.5' : 'p-4';

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelect();
          }
        }}
        style={{
          borderTopColor: topColor,
          borderTopWidth: topColor ? '3px' : undefined,
        }}
        className={`group relative min-w-[140px] min-h-[140px] w-full max-w-[200px] flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 rounded-2xl shadow-sm transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-lg hover:border-blue-500 ${paddingClass}`}
      >
        {showSyncIndicator && syncStatus && (
          <span
            title={
              syncStatus === 'synced'
                ? 'Sincronizado'
                : syncStatus === 'pending'
                ? 'Pendiente de sincronización'
                : 'Conflicto de sincronización'
            }
            className={`absolute top-2.5 right-2.5 w-3 h-3 rounded-full ring-2 ring-white ${
              syncStatus === 'synced'
                ? 'bg-emerald-500'
                : syncStatus === 'pending'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-red-500'
            }`}
          />
        )}

        <div className="relative w-16 h-16 shrink-0">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={`${person.firstName} ${person.lastName || ''}`}
              className="w-16 h-16 rounded-full object-cover ring-2 ring-slate-100"
              loading="lazy"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-base font-semibold">
              {initials}
            </div>
          )}
        </div>

        {showAddActions && (
          <div className="hidden md:flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity absolute -bottom-3 left-1/2 -translate-x-1/2 z-10">
            {onAddChild && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddChild();
                }}
                title="Agregar hijo"
                className="px-2 py-0.5 text-xs font-semibold rounded-full bg-white border border-slate-300 text-slate-700 shadow-sm hover:bg-blue-50 hover:border-blue-400 hover:text-blue-600"
              >
                + Hijo
              </button>
            )}
            {onAddSpouse && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddSpouse();
                }}
                title="Agregar pareja"
                className="px-2 py-0.5 text-xs font-semibold rounded-full bg-white border border-slate-300 text-slate-700 shadow-sm hover:bg-purple-50 hover:border-purple-400 hover:text-purple-600"
              >
                + Pareja
              </button>
            )}
          </div>
        )}

        <p className="text-[16px] font-bold text-[var(--ink,#0f172a)] text-center leading-tight line-clamp-2 w-full">
          {person.firstName} {person.lastName || ''}
        </p>

        <p className="text-xs text-[var(--muted,#64748b)] text-center line-clamp-1">
          {lifeText}
        </p>
      </div>
    );
  }
);

PersonCard.displayName = 'PersonCard';

function formatLifeDates(person: Person): string {
  const birth = person.birthDate?.year ? String(person.birthDate.year) : '—';
  const death = person.deathDate?.year ? String(person.deathDate.year) : '—';

  if (person.lifeStatus === 'deceased' && person.deathDate?.year) {
    return `${birth} - ${death}`;
  }
  if (person.lifeStatus === 'alive') {
    return `${birth} - Presente`;
  }
  return `${birth} - ?`;
}

export default PersonCard;