# FASE 4: REDESÍNDO DE NODOS FAMILIARES

Las personas NO deben verse como cajas de datos. Deben sentirse como tarjetas familiares modernas.

## Nueva Diseño de Persona Card

Cada tarjeta debe mostrar:
- Fotografía principal (prominente, ocupa mayor espacio)
- Nombre (texto limpio, tipografía clara)
- Información mínima (solo lo esencial)
- Diseño limpio (sin bordes agresivos)
- Bordes suaves (radius-xl, sombras ligeras)
- Sombras ligeras (shadow-sm o nada)
- Estados visuales elegantes (hover, seleccionado)

## Al seleccionar un integrante:

### Elevación visual
- Shadow-lg o shadow-xl al seleccionar
- Elevación de 4-8px del resto de nodos

### Resaltado
- Border-primary-500 o border-accent-500
- Sutil cambio de color de fondo
- Mantener coherencia con paleta visual

### Microanimaciones suaves
- Transición 200ms en todos los cambios de estado
- Hover: escala 1.02 + sombra
- Select: escala 1.05 + sombra prominente
- Exit selección: transición suave de regreso

## Inspiración Visual

### Pinterest
- Tarjetas con fotos variadas
- Layout grid pero fluido
- Hover effects sutiles

### Apple Photos
- Miniaturas con enfoque en la foto
- Información mínima visible hasta hover
- Animaciones fluidas de selección

### Google Photos
- Grid de fotos recognizable
- Selección resaltada suavemente
- Estados visuales claros

## especificaciones técnicas

### Antes (FamilyNode actual):
```tsx
className={cn(
  'bg-white dark:bg-slate-800 shadow-md border-2 border-l-4 overflow-hidden',
  visualStyle?.cardShape === 'square' ? 'rounded-md' : 'rounded-xl',
  'w-56 cursor-pointer transition-all duration-200',
  selected ? 'border-primary-500 shadow-lg scale-105' : 'border-slate-200 dark:border-slate-700',
  genderBorderColor,
  isTreeCenter && 'ring-2 ring-accent-400 ring-offset-2 dark:ring-offset-slate-900',
  !isAlive && 'opacity-70 grayscale',
  'hover:bg-opacity-90 dark:hover:bg-opacity-80'
)}
```

### Después (Nuevo diseño):
```tsx
className={cn(
  'group transition-all duration-200',
  'relative aspect-square',  /* Proporción cuadrada consistente */
  'rounded-2xl',            /* Bordes más suaves */
  'shadow-sm',              /* Sombra ligera */
  'bg-white dark:bg-slate-800',
  
  /* Estado seleccionado */
  selected ? 'shadow-lg hover:shadow-xl' : 'shadow-sm hover:shadow-medium',
  
  /* Estado hover */
  'group-hover:scale-105 group-hover:shadow-md',
  
  /* Estado árbol center */
  isTreeCenter && 'ring-4 ring-primary-500 ring-offset-2'
)}
```

### Contenido interno (mínimo):
```tsx
// Solo: foto + nombre
// Sin badges de generación, sin indicadores de estado complejos
// Sin borders por género

<div className="absolute inset-0">
  {photoUrl ? (
    <img src={photoUrl} alt={label} className="w-full h-full object-cover rounded-2xl" />
  ) : (
    <div 
      className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-600 dark:to-slate-700 flex items-center justify-center"
    >
      <User className="w-8 h-8 text-slate-400" />
    </div>
  )}
</div>

<h3 className="absolute bottom-2 left-2 right-2 text-center text-sm font-medium">
  {label}
</h3>
```

---

**IMPACTO**: Las personas dejan de ser "cajas de datos" y se convierten en "tarjetas visuales familiares". El enfoque está en la fotografía y el nombre, eliminando el ruido de badges y indicadores innecesarios.

**RIESGOS**: 
- Pérdida de información visible (fechas, estado) - pero esto se recupera con hover/tooltips
- Usuarios que dependen de los indicadores visuales (generación, estado)
- Necesidad de re-educación visual