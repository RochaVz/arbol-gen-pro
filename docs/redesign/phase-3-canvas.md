# FASE 3: CONVERSIÓN A EXPERIENCIA TIPO CANVAS

Reestructurar la navegación para que el árbol se comporte como un espacio infinito.

## Implementación:

### Pan con mouse
- Detectar click-middle-drag o Shift+click-drag para panear el canvas
- Evitar conflictos con selección de texto
- Movimiento fluido sin saltos

### Drag canvas
- Arrastrar el fondo vacío del canvas para moverse por el árbol
- Indicador visual de posición relativa
- Límites suaves para evitar "perderse" en el vacío

### Zoom suave
- Animación de 200-300ms al hacer zoom
- Desde el punto donde el cursor está, no desde el centro
- Rango de zoom: 50% a 300%

### Zoom con rueda
- Rueda del mouse para zoom incremental
- Shift+ruedo para zoom más rápido
- Prevención de zoom excesivo que pierda el contexto

### Zoom táctil
- Pinch to zoom en pantallas táctiles
- Two-finger drag para pan
- Gestos naturales tipo móvil

### Centrado automático
- Al seleccionar un nodo, centrar el canvas automáticamente
- Animación suave al centrarse
- Mantener la posición relativa de otros nodos

### Mini animaciones fluidas
- Hover effects en nodos (elevación pequeña, sombra)
- Selección con escala suave (scale-105 a scale-100)
- Transiciones de 150ms en todos los cambios de estado
- Easing curve consistente (ease-in-out)

## Restricciones Visuales

- NO mostrar controles permanentes (como en ReactFlow default)
- Los controles aparecen solo al pasar el mouse sobre el área vacía
- Opción "mostrar controles" solo en modo configuración
- Mobile: gestos táctiles nativos

## Diseño del Canvas

```
Antes:                   Después:
│   │   │   │            │                               │
│   │   │   │            │   Árbol como lienzo infinito    │
│   │   │   │            │   - Pan fluido              │
│───│───│───│───│  --->  │   - Zoom con rueda        │
│   │   │   │            │   - Sin grades visibles     │
│   │   │   │            │   - Nodos como tarjetas Pinterest│
└───┴───┴───┴───┘            └─────────────────────────────┘
```

---

**IMPACTO**: El usuario deja de ver "páginas de árbol" y comienza a "explorar un lienzo visual". La experiencia se vuelve parecida a Canva o Pinterest donde se puede navegar libremente.

**RIESGOS**: 
- Usuarios acostumbrados a controles permanentes pueden sentirse perdidos
- Necesidad de educación visual (tooltips iniciales)
- Rendimiento con muchos nodos y zoom extensivo