import React from "react";
import { cn } from "../../utils/cn";
import { PremiumAvatar } from "../ui/PremiumAvatar";
import { formatLifeDates, getPlace } from "../../../features/person/components/PersonHeader";
import type { Person } from "../../../core/db/schema";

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
    visualStyle?: unknown;
  };
  selected: boolean;
}> = ({ data, selected }) => {
  const { label, person, photoUrl, showPhotos, showDates, showLabels, generation } = data;
  const place = getPlace(person);

  const statusText = person.lifeStatus === "alive" ? "🟢 Vivo" : "⚰️ Fallecido";
  const statusColor =
    person.lifeStatus === "alive"
      ? "var(--color-life-alive)"
      : "var(--color-life-deceased)";
  const lifeText = formatLifeDates(person);

  const nodeClassName = cn(
    "flex flex-col items-center py-3 px-2 rounded-2xl transition-all duration-200 cursor-pointer",
    selected ? "shadow-lg scale-105" : "shadow-sm",
    "bg-bg-card border border-border/60 hover:shadow-md"
  );

  return (
    <div
      className={nodeClassName}
      role="button"
      tabIndex={0}
      onClick={() => console.log("Person node clicked:", label)}
    >
      {showPhotos && photoUrl && (
        <PremiumAvatar
          src={photoUrl}
          name={`${person.firstName} ${person.lastName || ""}`}
          size="sm"
          className="mb-2"
        />
      )}

      {showLabels && (
        <h3 className="text-sm font-medium text-foreground font-serif-titles line-clamp-1 mb-1 truncate">
          {label}
        </h3>
      )}

      {showDates && (
        <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
          {lifeText}
        </p>
      )}

      {showLabels && place && place !== "—" && (
        <p className="text-xs text-muted-foreground capitalize">📍 {place}</p>
      )}

      <p className="text-xs font-medium">
        <span style={{ color: statusColor, marginRight: "2px" }}>
          {statusText}
        </span>
      </p>

      {generation !== undefined && (
        <span className="text-xs font-medium mt-1">G{generation}</span>
      )}
    </div>
  );
};