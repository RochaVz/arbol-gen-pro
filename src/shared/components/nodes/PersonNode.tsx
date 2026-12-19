import React from "react";
import { cn } from "../../utils/cn";
import { PremiumAvatar } from "../../components/ui/PremiumAvatar";
import { formatLifeDates, getPlace } from "../../features/person/components/PersonHeader";
import type { Person } from "../../core/db/schema";

/**
 * PersonNode für ReactFlow - Puente que adapta el premium PersonNode
 * al sistema de nodos de ReactFlow.
 * 
 * Mantiene compatibilidad con la estructura de datos de FamilyNode
 * mientras usa el diseño premium de PersonNode.
 */
export const ReactFlowPersonNode: React.FC<{
  data: {
    label: string;
    person: Person;
    photoUrl?: string;
    isAlive: boolean;
    isTreeCenter: boolean;
    generation?: number;
    showPhotos: boolean;
    showDates: boolean;
    showLabels: boolean;
    visualStyle?: any;
  };
  selected: boolean;
}> = ({
  data,
  selected,
}) => {
  const { label, person, photoUrl, showPhotos, showDates, showLabels, generation } = data;
  const place = getPlace(person);

  // Determinar el texto del estado
  const statusText = person.lifeStatus === "alive" ? "🟢 Vivo" : "⚰️ Fallecido";
  const statusColor = person.lifeStatus === "alive" ? "var(--color-life-alive)" : "var(--color-life-deceased)";

  // Formato de fechas
  const lifeText = formatLifeDates(person);

  // Placeholder
  const placeholder = person.photoUrl
    ? "📸"
    : showLabels
      ? person.firstName?.[0] || "?"
      : "👤";

  // Estilos del nodo basados en visualStyle
  const nodeClassName = cn(
    "flex flex-col items-center py-3 px-2 rounded-2xl transition-all duration-200 cursor-pointer",
    selected ? "shadow-lg scale-105" : "shadow-sm",
    "bg-bg-card border border-border/60",
    "shadow-sm",
    "hover:shadow-md hover:scale-101",
    "transition-all"
  );

  return (
    <div
      className={nodeClassName}
      role="button"
      tabIndex={0}
      onClick={() => console.log("Person node clicked:", label)}
    >
      {/* Avatar section */}
      {showPhotos && photoUrl && (
        <PremiumAvatar
          src={photoUrl}
          name={person.firstName + " " + (person.lastName || "")}
          size="sm"
          className="mb-2"
        />
      )}

      {/* Name */}
      {showLabels && (
        <h3 className="text-sm font-medium text-foreground font-serif-titles line-clamp-1 mb-1 truncate">
          {label}
        </h3>
      )}

      {/* Dates */}
      {showDates && (
        <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
          {lifeText}
        </p>
      )}

      {/* Location */}
      {showLabels && place && place !== "—" && (
        <p className="text-xs text-muted-foreground capitalize">
          📍 {place}
        </p>
      )}

      {/* Status badge */}
      <p className="text-xs font-medium">
        <span
          style={{ color: statusColor, marginRight: "2px" }}
        >
          {statusText}
        </span>
      </p>

      {/* Generation badge */}
      {generation !== undefined && (
        <span className="text-xs font-medium mt-1">
          G{generation}
        </span>
      )}
    </div>
  );
};