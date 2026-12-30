import React from "react";
import { cn } from "../../utils/cn";
import type { HTMLAttributes } from "react";

/**
 * PremiumAvatar — Avatar premium con glassmorphism y efecto de elevación.
 * Soporte para foto, iniciales con monograma, y estados de vida.
 * Bordes suaves 12-18px, sombras elegantes, animaciones sutiles.
 */
export interface PremiumAvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  deceased?: boolean;
  className?: string;
}

/**
 * Tamaños del avatar: sm(32px), md(48px), lg(64px), xl(80px)
 * Los valores corresponden a las clases Tailwind w-*, h-*
 */
const SIZE_MAP: Record<string, { class: string; textSize: string }> = {
  sm: { class: "w-16 h-16", textSize: "text-sm" },
  md: { class: "w-24 h-24", textSize: "text-base" },
  lg: { class: "w-32 h-32", textSize: "text-lg" },
  xl: { class: "w-40 h-40", textSize: "text-xl" },
};

/**
 * Renderiza un avatar premium con:
 * - Glassmorphism ligero con backdrop-filter
 * - Foto real si existe, iniciales monograma si no
 * - Efecto de elevación en hover
 * - Estado (Vivo/Fallecido) con badge sutil
 */
export const PremiumAvatar = React.forwardRef<
  HTMLDivElement,
  PremiumAvatarProps
>(
  ({
    src,
    alt,
    name,
    size = "md",
    deceased = false,
    className = "",
    ...props
  },
  ref,
) => {
  const sizeCfg = SIZE_MAP[size];
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .filter(Boolean)
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  // Determinar el color según el estado
  const avatarBg = deceased
    ? "rgba(15, 23, 42, 0.8)" /* Fondo sutil para fallecidos */
    : "rgba(255, 255, 255, 0.8)"; /* Fondo transparente para vivos */

  return (
    <div
      ref={ref}
      className={cn(
        "relative inline-flex items-center justify-center",
        sizeCfg.class,
        "rounded-2xl", /* 18px radius como especifica el diseño */
        "overflow-hidden",
        "border", /* Usar variable CSS */
        "border-border-light", /* Borde ligero */
        "shadow-sm", /* Sombra suave */
        "transition-all",
        "duration-200",
        "hover:shadow-md", /* Elevación en hover */
        "hover:opacity-90", /* Ligera opacidad reduce en hover */
        className,
      )}
      style={{
        backgroundColor: avatarBg,
        ...props.style,
      }}
      role={src ? undefined : "img"}
      aria-label={src ? undefined : alt || name || "Avatar"}
    >
      {/* Contenido del avatar */}
      {src ? (
        <img
          src={src}
          alt={alt || name || "Foto de perfil"}
          className={cn(
            "w-full h-full object-cover",
            "transition-transform",
            "duration-300",
            "hover:scale-105", /* Efecto zoom suave en hover */
          )}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div
          className={cn(
            "w-full h-full flex items-center justify-center",
            "text-center",
            sizeCfg.textSize,
            "font-semibold",
            "capitalize",
            "transition-colors",
            "duration-200",
          )}
        >
          <span className={sizeCfg.textSize}>{initials}</span>
        </div>
      )}

      {/* Badge de estado - solo para fallecidos */}
      {deceased && (
        <span
          className="absolute -right-1 -bottom-1 w-6 h-6 rounded-full border-2 border-surface/50"
          style={{
            backgroundColor: "var(--color-bg-card)",
          }}
        >
          ✝
        </span>
      )}
    </div>
  );
});

PremiumAvatar.displayName = "PremiumAvatar";