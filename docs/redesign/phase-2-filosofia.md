# FASE 2: NUEVA FILOSOFÍA DE INTERFAZ

Aplicar los siguientes principios:

## PRINCIPIO 1: El árbol ocupa mínimo 85% de la pantalla

- La interfaz de árbol debe expandirse para consumir la mayor parte del espacio disponible
- Los controles y navegación deben reducirse a un margen mínimo
- En dispositivos móviles, el árbol ocupa el 100% y los controles aparecen en un panel deslizante

## PRINCIPIO 2: Eliminar elementos visibles que no se utilicen constantemente

- Quitar permanently la TreeToolbar
- Quitar permanentemente la AppearanceControls
- Quitar permanentemente la TreeTemplateGallery
- Solo mantener búsqueda y acción de "agregar" visibles

## PRINCIPIO 3: Acciones contextuales únicamente cuando el usuario selecciona una persona

- Los menús de acciones aparecen solo sobre el nodo seleccionado
- No hay paneles laterales permanentes con opciones
- Al hacer clic en un nodo, surge un menú flotante contextual
- Al hacer clic fuera, el menú desaparece

## PRINCIPIO 4: Priorizar fotografías sobre texto

- Las fotos de perfil deben ser el foco visual principal
- El nombre debe ser secundario a la imagen
- El texto debe ser mínimo y legible, no dominante
- Las tarjetas de persona deben ser reconocibles por la imagen, no solo por el texto

## PRINCIPIO 5: Reducir carga cognitiva

- Eliminar conmutadores y toggles visibles
- Reducir opciones de configuración en vista principal
- Agrupar configuraciones en modo "configuración" accesible pero no intrusivo
- Cada elemento en pantalla debe tener un propósito claro

## PRINCIPIO 6: No mostrar configuraciones avanzadas en la vista principal

- Todas las configuraciones van a un modo "Configuración" accessible desde perfil
- La vista por defecto es la experiencia limpia y enfocada
- Las configuraciones avanzadas requieren entrada intencional para aparecer

---

## RESULTADO ESPERADO FASE 2

La interfaz pasa de este estado:

```
┌─────────────────────────────────────────────────┐
│ TreeToolbar: [Agregar] [Buscar] [Configuración] │  ← Siempre visible, ruido visual
├─────────────────────────────────────────────────┤
│ AppearanceControls: [Fotos] [Fechas] [Labels]   │  ← 6 toggles visibles
│                    [Grid] [Conexiones]        │
├─────────────────────────────────────────────────┤
│ TreeTemplateGallery: [Clásico] [Radial] [etc]  │  ← Siempre visible
├─────────────────────────────────────────────────┤
│ Tree Visualización: Grid fijo de tarjetas       │  ← 15% del espacio o menos
│                   con información densa         │
└─────────────────────────────────────────────────┤
```

A este estado:

```
┌─────────────────────────────────────────────────┐
│ [Búsqueda] [+ Agregar familiar]                 │  ← Solo 2 controles mínimos
├─────────────────────────────────────────────────┤
│ ██████████████████████████████████████████████████ │  ← Árbol ocupa ~90%+
│    Lienzo visual infinito con nodos             │
│    - Pan con mouse                              │
│    - Drag canvas                                │
│    - Zoom suave con rueda                       │
│    - Centrado automático                        │
│    Nodos: foto + nombre solo                    │
│    - Sin badges innecesarios                    │
│    - Sombras ligeras, bordes suaves             │
│    - Microanimaciones al hover                  │
├─────────────────────────────────────────────────┤
│ Menú contextual ↑                               │  ← Solo al seleccionar nodo
│   [Editar] [Añadir hijo] [Ver detalles]         │
└─────────────────────────────────────────────────┘
```

---

**IMPACTO**: Reducción estimada de ruido visual ~60-70%, experiencia pasando de "administrador de datos" a "explorador de árbol visual".