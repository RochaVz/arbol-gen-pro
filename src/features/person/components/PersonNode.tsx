import React from "react";
import { motion } from "framer-motion";
import { cn } from "../../../shared/utils/cn";
import { PremiumAvatar } from "../../../shared/components/ui/PremiumAvatar";
import { usePersonStore } from "../../../store/personStore";
import { formatLifeDates, getPlace } from "./PersonHeader";
import type { Person } from "../../../core/db/schema";

export interface PersonNodeProps {
  person: Person;
  photoUrl?: string;
  tags?: string[];
  onSelect?: (personId: string) => void;
  size?: "sm" | "md" | "lg";
  showStatus?: boolean;
  showTags?: boolean;
  className?: string;
}

export const PersonNode: React.FC<PersonNodeProps> = ({
  person,
  photoUrl,
  tags = [],
  onSelect,
  size = "md",
  showStatus = true,
  showTags = true,
  className = "",
}) => {
  const setSelectedPerson = usePersonStore((s) => s.setSelectedPerson);

  const lifeText = formatLifeDates(person);
  const place = getPlace(person);

  const statusText = person.lifeStatus === "alive" ? "🟢 Vivo" : "⚰️ Fallecido";
  const statusColor =
    person.lifeStatus === "alive"
      ? "var(--color-life-alive)"
      : "var(--color-life-deceased)";

  const handleSelect = () => {
    onSelect?.(person.id);
    setSelectedPerson(person.id);
  };

  const nodeSize = size === "sm" ? "sm" : size === "lg" ? "lg" : "md";

  return (
    <motion.div
      whileHover={{ scale: 1.08, boxShadow: "0 10px 30px -5px rgba(59, 130, 246, 0.2)" }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "group relative flex flex-col items-center py-4 px-3 rounded-3xl transition-all duration-300 cursor-pointer",
        "bg-bg-card border border-border shadow-sm hover:shadow-md",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className
      )}
      role="button"
      tabIndex={0}
      aria-label={`${person.firstName} ${person.lastName || ""}`.trim()}
      onClick={handleSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleSelect();
        }
      }}
    >
      <PremiumAvatar
        src={photoUrl}
        alt={`${person.firstName} ${person.lastName || ""} foto familiar`.trim()}
        name={`${person.firstName} ${person.lastName || ""}`}
        size={nodeSize}
        deceased={person.lifeStatus === "deceased"}
        className="mb-3"
      />

      <h3 className="text-lg sm:text-base font-bold text-foreground font-serif-titles line-clamp-1 mb-1">
        {person.firstName} {person.lastName || ""}
      </h3>

      <p className="text-sm text-muted-foreground line-clamp-1 mb-3">
        {lifeText}
      </p>

      {place && place !== "—" && (
        <p className="text-xs text-muted-foreground capitalize">📍 {place}</p>
      )}

      {showStatus && (
        <span className="mt-2 text-xs font-medium">
          <span style={{ color: statusColor, marginRight: "2px" }}>
            {statusText}
          </span>
        </span>
      )}

      {showTags && tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-full text-xs text-muted-foreground border border-border/30 bg-border/5"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {onSelect && (
        <span
          className="absolute -top-1 -left-1 w-3 h-3 rounded-full border-2 border-primary opacity-0 group-hover:opacity-50 transition-opacity"
          aria-hidden="true"
        />
      )}
    </motion.div>
  );
};

export const PersonNodeSmall: React.FC<PersonNodeProps> = ({
  person,
  photoUrl,
  onSelect,
  showStatus = false,
  className = "",
}) => {
  const lifeText = formatLifeDates(person);

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "relative flex-shrink-0 flex flex-col items-center py-2 px-3 rounded-2xl transition-all duration-200 cursor-pointer",
        "bg-bg-card border border-border/50 hover:bg-border/80 hover:shadow-sm text-sm",
        className
      )}
      role="button"
      tabIndex={0}
      onClick={() => onSelect?.(person.id)}
    >
      <PremiumAvatar
        src={photoUrl}
        name={person.firstName}
        size="sm"
        deceased={person.lifeStatus === "deceased"}
        className="mb-2"
      />

      <div className="text-center line-clamp-1">
        <span className="font-medium text-foreground truncate">
          {person.firstName} {person.lastName || ""}
        </span>
        {showStatus && (
          <span className="text-xs text-muted-foreground mt-1 block">
            {lifeText}
          </span>
        )}
      </div>
    </motion.div>
  );
};