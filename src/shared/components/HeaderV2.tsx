import React, { useState } from "react";
import { Search } from "lucide-react";
import { useAppStore } from "../../store";
import { PremiumAvatar } from "../components/ui/PremiumAvatar";
import { Button } from "../components/ui/Button";

/**
 * PremiumHeader — Header estilo Notion con breadcrumbs, buscador y acciones.
 * 
 * Características:
 * - Título principal con breadcrumbs
 * - Buscador integrado con icono
 * - Grupo de acciones derecha: Importar, Exportar, Compartir
 * - Avatar usuario con dropdown
 * - Glassmorphism ligero y animaciones sutiles
 */
export interface PremiumHeaderProps {
  title: string;
  subtitle?: string;
  onImportGEDCOM?: () => void;
  onExport?: () => void;
  onShare?: () => void;
  onLogout?: () => void;
  userName?: string;
  className?: string;
}

/**
 * BreadCrumb — Componente de migas de pan para el header.
 */
const BreadCrumb = ({
  items,
  separator = "→",
}: {
  items: string[];
  separator?: string;
}) => {
  return (
    <nav className="flex items-center gap-1 px-2 text-sm text-muted-foreground">
      {items.map((item, index) => (
        <span key={index} className="relative inline-flex items-center">
          <span>
            {item}
          </span>
          {index < items.length - 1 && (
            <span className="mx-1 text-xs opacity-60">
              {separator}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
});

/**
 * UserMenu — Menú desplegable del usuario.
 */
const UserMenu = ({
  userName,
  onLogout,
}: {
  userName: string;
  onLogout: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <PremiumAvatar
        size="sm"
        className="ring-0"
        onClick={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-48 rounded-xl border border-border/50 bg-bg-card p-4 shadow-premium"
        >
          <p className="text-sm font-medium text-fg-primary mb-3">{userName}</p>
          <Button size="sm" variant="ghost" onClick={onLogout}>
            Cerrar sesión
          </Button>
        </div>
      )}
    </div>
  );
};

/**
 * ToolbarActions — Botones de acción en la derecha del header.
 */
const ToolbarActions = ({
  onImportGEDCOM,
  onExport,
  onShare,
}: {
  onImportGEDCOM?: () => void;
  onExport?: () => void;
  onShare?: () => void;
}) => {
  return (
    <div className="flex items-center gap-2">
      {onImportGEDCOM && (
        <Button
          variant="outline"
          size="sm"
          onClick={onImportGEDCOM}
          className="py-1 px-3 text-sm"
        >
          📥 Importar GEDCOM
        </Button>
      )}
      {onExport && (
        <Button variant="outline" size="sm" onClick={onExport} className="py-1 px-3 text-sm">
          📤 Exportar
        </Button>
      )}
      {onShare && (
        <Button variant="ghost" size="sm" onClick={onShare} className="py-1 px-3 text-sm">
          📤 Compartir
        </Button>
      )}
    </div>
  );
});

/**
 * PremiumHeader — Header principal premium estilo Notion.
 */
export const PremiumHeader: React.FC<PremiumHeaderProps> = ({
  title,
  subtitle,
  onImportGEDCOM,
  onExport,
  onShare,
  onLogout,
  userName,
  className = "",
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const { selectPerson } = useAppStore();

  return (
    <header
      className={cn(
        "border-b border-border/50 bg-bg-card/80 backdrop-blur-sm sticky top-0 z-20",
        className,
      )}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 sm:py-6">
        <div className="flex items-center justify-between gap-6">
          {/* Izquierda: Título y breadcrumbs */}
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-fg-primary font-serif-titles">
              {title}
            </h1>

            {subtitle && (
              <p className="text-sm sm:text-base text-fg-secondary mt-1">
                {subtitle}
              </p>
            )}
          </div>

          {/* Derecha: Breadcrumbs y acciones */}
          <div className="flex items-center gap-4">
            {/* Breadcrumbs */}
            <nav className="hidden sm:flex items-center gap-1 px-2">
              <BreadCrumb
                items={["Inicio", title]}
                separator="→"
              />
            </nav>

            {/* Toolbar de acciones */}
            <ToolbarActions
              onImportGEDCOM={onImportGEDCOM}
              onExport={onExport}
              onShare={onShare}
            />

            {/* Menú de usuario */}
            <UserMenu
              userName={userName || "Usuario"}
              onLogout={onLogout}
            />
          </div>
        </div>
      </div>
    </header>
  );
});

PremiumHeader.displayName = "PremiumHeader";