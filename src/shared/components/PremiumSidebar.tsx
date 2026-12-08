import React, { useState } from "react";
import { cn } from "./utils/cn";
import {
  Calendar,
  Users,
  Tag,
  Brush,
  Dna,
  Settings,
} from "lucide-react";

/**
 * Interfaz de props para el toggle de sidebar.
 */
export interface SidebarToggleProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onToggle: () => void;
}

/**
 * SidebarToggle — Botón toggle premium para la sidebar.
 * 
 * Un botón estilo tarjeta que indica su estado activo/inactivo con
 * border-gradient sutil y sombra elegante.
 */
const SidebarToggle = ({
  icon,
  label,
  isActive,
  onToggle,
}: SidebarToggleProps) => {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "flex flex-col items-center gap-1 rounded-xl p-3 transition-all duration-200 cursor-pointer",
        "border border-border/50",
        isActive
          ? "bg-primary/10 text-primary border-primary border-primary/20 shadow-sm hover:shadow-md hover:scale-105"
          : "text-muted-foreground hover:text-fg-primary hover:bg-bg-card/50 hover:scale-101"
      )}
      aria-pressed={isActive}
      role="toggle"
    >
      <icon className="w-4 h-4 mb-1" />
      <span className="text-xs font-medium capitalize">{label}</span>
    </button>
  );
};

/**
 * SidebarSection — Sección del sidebar con título estilizado.
 */
const SidebarSection = ({
  title,
}: {
  title: string;
}) => {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
      {title}
    </p>
  );
});

/**
 * PremiumSidebar — Sidebar moderno con toggles tipo botón premium.
 * 
 * Reemplaza checklist actuales con botones toggle premium.
 * Diseño emocional con colores cálidos y.iconos significativos.
 * Cada toggle es un botón tipo toggle premium con:
 * - Background transparente con border cuando está inactivo
 * - Background con gradient sutil cuando está activo
 * - Icono lucide + label texto
 * - Transition todos 200ms
 * - Estados hover con escala 1.01
 */
export const PremiumSidebar: React.FC = () => {
  const toggles = [
    { id: "1", icon: <Calendar className="w-4 h-4" />, label: "Fechas", active: false },
    { id: "2", icon: <Users className="w-4 h-4" />, label: "Relaciones", active: false },
    { id: "3", icon: <Tag className="w-4 h-4" />, label: "Etiquetas", active: false },
    { id: "4", icon: <Brush className="w-4 h-4" />, label: "Temas", active: false },
    { id: "5", icon: <Dna className="w-4 h-4" />, label: "ADN", active: false },
    { id: "6", icon: <Settings className="w-4 h-4" />, label: "Configuración", active: false },
  ];

  return (
    <div className="space-y-1">
      <SidebarSection title="Filtros de visualización" />
      {toggles.map((toggle) => (
        <SidebarToggle
          key={toggle.id}
          icon={toggle.icon}
          label={toggle.label}
          isActive={toggle.active}
          onToggle={() => {
            // Toggle logic - marcar el seleccionado, desmarcar otros
            toggles.forEach((t) => (t.active = t.id === toggle.id));
            // Aquí iría la lógica para mostrar/ocultar secciones del árbol
          }}
        />
      ))}
      <SidebarSection title="Más opciones" />
      {toggles.map((toggle) => (
        <SidebarToggle
          key={toggle.id}
          icon={toggle.icon}
          label={toggle.label}
          isActive={toggle.active}
          onToggle={() => {
            // Toggle logic
            toggles.forEach((t) => (t.active = t.id === toggle.id));
          }}
        />
      ))}
    </div>
  );
});

PremiumSidebar.displayName = "PremiumSidebar";