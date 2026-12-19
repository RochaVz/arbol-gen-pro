import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, TreePine, Users, Image as ImageIcon, Settings, HelpCircle } from "lucide-react";
import { cn } from "../../utils/cn";

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

interface PremiumLayoutProps {
  children: React.ReactNode;
}

export const PremiumLayout: React.FC<PremiumLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const { pathname: currentPath } = useLocation();

  const sidebarItems: SidebarItem[] = [
    { id: "/", label: "Inicio", icon: <Home className="w-5 h-5" />, active: currentPath === "/", onClick: () => navigate("/") },
    { id: "/tree", label: "Árbol Genealógico", icon: <TreePine className="w-5 h-5" />, active: currentPath === "/tree", onClick: () => navigate("/tree") },
    { id: "/family", label: "Familia", icon: <Users className="w-5 h-5" />, active: currentPath === "/family", onClick: () => navigate("/family") },
    { id: "/gallery", label: "Fotos", icon: <ImageIcon className="w-5 h-5" />, active: currentPath === "/gallery", onClick: () => navigate("/gallery") },
    { id: "/settings", label: "Configuración", icon: <Settings className="w-5 h-5" />, active: currentPath === "/settings", onClick: () => navigate("/settings") },
    { id: "/help", label: "Ayuda", icon: <HelpCircle className="w-5 h-5" />, active: currentPath === "/help", onClick: () => navigate("/help") },
  ];

  return (
    <div className="flex h-screen bg-bg-base">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-border/50 bg-bg-card flex flex-col">
        <nav className="flex-1 p-4 space-y-1">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={item.onClick}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                item.active
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-fg-secondary hover:text-fg-primary hover:bg-bg-base"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};

PremiumLayout.displayName = "PremiumLayout";
