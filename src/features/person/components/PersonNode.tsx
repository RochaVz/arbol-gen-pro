import React, { useState } from "react";
import { PremiumAvatar } from "../../../shared/components/ui/PremiumAvatar";
import { Button } from "../../../shared/components/ui/Button";
import { usePersonStore } from "../../core/db/personStore";
import { formatLifeDates, getPlace } from "./PersonHeader";

/**
 * Interfaz de props para el nodo de persona
 */
export interface PersonNodeProps {
  person: import("../../core/db/schema").Person;
  onSelect?: (personId: string) => void;
  size?: "sm" | "md" | "lg";
  showStatus?: boolean;
  showTags?: boolean;
  className?: string;
}

/**
 * Nodo de persona premium - Tarjeta estilo ficha con diseño emocional.
 * 
 * Características:
 * - Avatar circular grande con foto o iniciales
 * - Nombre destacado con tipografía serif
 * - Fechas de nacimiento/defunción formateadas
 * - Estado (Vivo/Fallecido) con color y ícono
 * - Etiquetas familiares como chips
 * - Hover con elevation raise y escala suave
 * - Click selecciona la persona
 * - Animations Framer Motion friendly
 */
export const PersonNode: React.FC<PersonNodeProps> = ({
  person,
  onSelect,
  size = "md",
  showStatus = true,
  showTags = true,
  className = "",
}) => {
  const [isHover, setIsHover] = useState(false);
  const { selectPerson } = usePersonStore();

  const lifeText = formatLifeDates(person);
  const place = getPlace(person);

  // Determinar el texto del estado
  const statusText = person.lifeStatus === "alive" ? "🟢 Vivo" : "⚰️ Fallecido";
  const statusColor = person.lifeStatus === "alive"
    ? "var(--color-life-alive)"
    : "var(--color-life-deceased)";

  // Etiquetas/familia
  const tags = person.tags?.map((tag: string) => (
    <span
      key={tag}
      className="px-2 py-0.5 rounded-full text-xs text-muted-foreground border border-border/30 bg-border/5"
    >
      {tag}
    </span>
  )) || [];

  const handleSelect = () => {
    onSelect?.(person.id);
    selectPerson?.(person.id);
  };

  const nodeSize = size === "sm" ? "sm" : size === "lg" ? "lg" : "md";

  return (
    <motion.div
      whileHover={{ scale: 1.08, shadow: "0 10px 30px -5px rgba(59, 130, 246, 0.2)" }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "group relative flex flex-col items-center py-4 px-3 rounded-3xl transition-all duration-300 cursor-pointer",
        isHover && "shadow-lg",
        "bg-bg-card border border-border rounded-3xl",
        "shadow-sm",
        "shadow-hover:shadow-md",
        "group-hover:scale-105",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        "aria-label: " + person.firstName + " " + (person.lastName || ""),
        className
      )}
      role="button"
      tabIndex={0}
      onClick={handleSelect}
    >
      {/* Avatar grande */}
      <PremiumAvatar
        src={person.photoUrl}
        name={person.firstName + " " + (person.lastName || "")}
        size={nodeSize}
        deceased={person.lifeStatus === "deceased"}
        className="mb-3"
      />

      {/* Nombre destacado */}
      <h3 className="text-lg sm:text-base font-bold text-foreground font-serif-titles line-clamp-1 mb-1">
        {person.firstName} {person.lastName || ""}
      </h3>

      {/* Fechas de vida */}
      <p className="text-sm sm:text-text-sm text-muted-foreground line-clamp-1 mb-3">
        {lifeText}
      </p>

      {/* Ubicación opcional */}
      {place && place !== "—" && (
        <p className="text-xs text-muted-foreground capitalize">
          📍 {place}
        </p>
      )}

      {/* Estado visible */}
      {showStatus && (
        <span className="mt-2 text-xs font-medium">
          <span
            style={{
              color: statusColor,
              marginRight: "2px",
            }}
          >
            {statusText}
          </span>
        </span>
      )}

      {/* Etiquetas familiares */}
      {showTags && tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags}
        </div>
      )}

      {/* Indicador de selección */}
      {onSelect && (
        <span
          className="absolute -top-1 -left-1 w-3 h-3 rounded-full border-2 border-primary opacity-0 group-hover:opacity-50 transition-opacity"
          aria-hidden="true"
        />
      )}
    </motion.div>
  );
};

/**
 * Versión pequeña del nodo para listas densas
 */
export const PersonNodeSmall: React.FC<PersonNodeProps> = ({
  person,
  onSelect,
  size = "sm",
  showStatus = false,
  showTags = false,
  className = "",
}) => {
  const lifeText = formatLifeDates(person);

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "relative flex-shrink-0 flex flex-col items-center py-2 px-3 rounded-2xl transition-all duration-200 cursor-pointer",
        "bg-bg-card border border-border/50 hover:bg-border/80 hover:shadow-sm",
        "text-sm",
        className,
      )}
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(person.id)}
    >
      <PremiumAvatar src={person.photoUrl} name={person.firstName} size="sm" deceased={person.lifeStatus === "deceased"} className="mb-2" />

      <div className="text-center line-clamp-1">
        <span className="font-medium text-foreground truncate">
          {person.firstName} {person.lastName || ""}
        </span>
        {showStatus && (
          <span className="text-xs text-muted-foreground mt-1">{lifeText}</span>
        )}
      </div>
    </motion.div>
  );
};