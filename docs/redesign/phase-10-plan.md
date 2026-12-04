# FASE 10: PLAN DE IMPLEMENTACIÓN

## Resumen Ejecutivo

Este plan detalla la transformación UX/UI completa de ARBOL-GEN-PRO de un sistema de gestión de datos a una experiencia tipo "Canva para familias". El proyecto se divide en 10 fases ejecutables.

### Objetivo Principal
Transformar la experiencia de "administrar registros" a "explorar un álbum familiar interactivo" donde el árbol sea el protagonista absoluto y ocupe mínimo 85% de la pantalla.

---

## Cronograma de Fases

### FASE 3: Conversión a Experiencia Tipo Canvas
**Estado**: Documentado en `docs/redesign/phase-3-canvas.md`

**Implementación**:
- Pan con mouse (Shift+click-drag o click-middle-drag)

### FASE 4: Rediseño de Nodos Familiares
**Estado**: Documentado en `docs/redesign/phase-4-nodos.md`

**Nuevo diseño de Persona Card**:
- Fotografía principal prominente

### FASE 5: Edición Contextual
**Estado**: Documentado en `docs/redesign/phase-5-contextual.md`

**Menú contextual al seleccionar persona**:
- Al hacer click en nodo → menú flota sobre él

### FASE 6: Simplificación de Formularios
**Estado**: Documentado en `docs/redesign/phase-6-formularios.md`

**Flujo de creación simplificado**:
- Antes: TreePage → Modal completo → 7 campos → Guardar

### FASE 7: Modo Exploración
**Estado**: Documentado en `docs/redesign/phase-7-exploracion.md`

**Estado de apertura inicial**:
- Mostrar únicamente: Árbol + Botón Agregar + Búsqueda + Centrar árbol

### FASE 8: Diseño para Adultos Mayores
**Estado**: Documentado en `docs/redesign/phase-8-mayores.md`

**Principios**:
- Tipografías legibles (Inter mínimo 16px)

### FASE 9: Sistema Visual
**Estado**: Documentado en `docs/redesign/phase-9-sistema-visual.md` (partes 1-3 completadas)

**Parte 1**: Paleta Moderna - colores cálidos, gradientes madera/dorado
**Parte 2**: Espaciados Consistentes - sistema 4px base

### FASE 10: Plan de Implementación Ejecutiva

**Orden recomendado de ejecución**:

```
FASE 1: Auditoría (HECHA)                    → Base informada
FASE 2: Filosofía                            → Directrices de oro
FASE 3: Canvas Navigation                    → Interacciones pan/zoom
FASE 4: Nodo Rediseño                        → Nueva apariencia FamilyNode
FASE 5: Edición Contextual                   → Menú contextual + modal minimal
FASE 6: Formularios Simplificados            → Creación mínima + info posterior
FASE 7: Modo Exploración                     → Vista inicial limpia
FASE 8: Validación Adultos Mayores           → Ajustes de accesibilidad
FASE 9: Sistema Visual                       → Tokens, tipografía, sombras
FASE 10: Ejecutar todos los cambios          → Implementación fase por fase
```

**Ejemplo de ejecución por fase**:

**Fase 3 - TreePage.tsx**:
- Remover AppearanceControls del render principal
- Remover TreeToolbar del render principal
- Remover TreeTemplateGallery del render principal
- Agregar state: showControls (hidden por defecto)
- Agregar efecto: controles aparecen on hover en fondo vacío
- Agregar: centrado automático al seleccionar nodo
- Agregar: animaciones de zoom suave

**Fase 4 - FamilyNode.tsx**:
- Nuevo diseño: foto + nombre solamente
- Remover border por género
- Remover badges de generación, estado
- Agregar group-hover effects
- Agregar selected state con shadow-lg + ring
- Reducir width de card (w-48 en lugar de w-56)
- Agregar transición 200ms en todos estados

**Fase 5 - FamilyNode.tsx + PersonPage.tsx + AddFamilyMemberModal.tsx**:
- Agregar onClick que abra menú contextual sobre nodo
- Menú con 6 acciones: [Editar], [Añadir hijo], [Añadir padre], [Añadir madre], [Añadir pareja], [Ver detalles]
- Menú despise al click fuera
- Transformar PersonPage de formulario completo a modo ver detalles
- Rediseñar AddFamilyMemberModal a modal minimal (solo nombre + foto + guardar)

**Fase 6 - AddFamilyMemberModal.tsx + TreePage.tsx**:
- Campos: solo Nombre (obligatorio) + Foto (opcional, drag&drop o omitir)
- Botón Guardar: primary, disabled si sin nombre
- Toast confirmación: "Familiar agregado exitosamente"
- Cerrar modal automáticamente después de guardar
- Botón "+" always visible en vista inicial
- Después de guardar: mostrar menú contextual "Añadir relaciones"

**Fase 7 - TreePage.tsx**:
- Estado inicial: showControls: false, mostrar solo árbol + búsqueda + +
- Botón "+" always visible o on hover
- Búsqueda siempre visible
- Árbol centrado automáticamente

**Fase 8 - Revisión global**:
- Revisar todos los colores por contraste 4.5:1
- Verificar tamaños mínimos de toque (44px)
- Asegurar focus-visible en todos los components
- Simplificar textos a lenguaje claro
- Confirmar máximo 3 clics para acciones comunes

**Fase 9 - Tokens y typography**:
- Actualizar `src/shared/design-system/tokens.css` con paleta final
- Actualizar `src/shared/design-system/typography.css` con escala final
- Aplicar nuevas clases CSS en FamilyNode, botones, modals
- Agregar animaciones con transition-normal (200ms) en todos componentes
- Probar en modo light y dark

---

## Verificación Final

**Checklist antes de considerar completado**:
- [ ] Árbol ocupa >= 85% de pantalla en vista inicial
- [ ] Controles AppearanceControls y TreeToolbar no visibles al abrir
- [ ] Nodo FamilyNode: foto + nombre, sin badges innecesarios
- [ ] Hover en nodo: scale 1.02 + shadow increase
- [ ] Selección de nodo: shadow-lg + ring-primary + scale 1.05
- [ ] Menú contextual al click en nodo con 6 acciones
- [ ] Modal minimal de crear: nombre + foto opcional + guardar
- [ ] Información adicional (fechas, biografía) capturarse después
- [ ] Zoom pan/zoom suave con rueda del mouse
- [ ] Centrado automático al seleccionar nodo
- [ ] Contraste de color mínimo 4.5:1 en todos elementos
- [ ] Botones táctiles mín. 44px height
- [ ] Focus-visible en todos elementos interactivos
- [ ] Máximo 3 clics para acciones comunes
- [ ] Tooltips educativos para features ocultas
- [ ] Paleta cálida (no corporativa) aplicada
- [ ] Sin apariencias de "sistema de gestión"
- [ ] Testado en modo light y dark

---

## Riesgos Globales

### Técnicos:
1. React Flow controls removal - dificultad para quitar completamente
2. Performance con zoom extensivo en muchos nodos
3. State management - múltiples states que pueden consolidarse
4. Offline-first compatibility - cambios UI no deben romper offline

### UX:
1. Power users feeling limitados - some users want advanced features
2. Descubribilidad - features ocultos demasiado
3. Información perdida - features antiguas removidas (regla: no eliminar, solo recontextualizar)

### Negocio:
1. Resistencia al cambio - usuarios que prefieren interfaz antigua
2. Menos información visible inicialmente - education gradual necesaria

---

## CONCLUSIÓN

Transforma ARBOL-GEN-PRO de sistema de gestión a "Canva para familias". Implementar fase por fase en orden especificado. Validar después de cada fase. Objetivo: usuario sienta "explorando historia visual de mi familia" no "editando registros".

**Próximo paso**: Ejecutar Fase 3 después de esta planificación.
**Parte 3**: Escala Tipográfica - Inter, Playfair Display, tamaños y leading
**Parte 4 pendiente**: Sistema de Sombras, Estados Hover, Animaciones Suaves, Principios de Diseño Visual

**Inspiración**: Apple, Notion, Canva, Pinterest

**Principios**: Calidez sobre corporativo, Familiar no administrativo, Jerarquía visual clara

**Order**: Definir tokens y typography CSS para aplicar en el código
- Botones grandes (mín. 44px táctil)
- Contraste alto (4.5:1 mínimo WCAG AA)
- Menos clics (máx. 3 para acciones comunes)
- Menos decisiones (flujos lineales, sin menús anidados > 2 niveles)
- Menos ruido visual (eliminado lo decorativo innecesario)

**Checklist**: Visual, interacción, flujo, contenido, accesibilidad

**Riesgo**: Validar que la aplicación sea usable por persona de 70+ sin experiencia tecnológica

**Order**: Validación final antes de testing
- Todo lo demás oculto (AppearanceControls, Toolbar, TemplateGallery, SideNav)
- Las herramientas aparecen únicamente cuando son requeridas

**Cómo aparecen las herramientas**:
1. Hover/swipe en área vacía → controles temporales
2. Seleccionar nodo → menú contextual
3. Presionar botón + → modal minimal
4. Atajo de teclado: `?` → atajos

**Riesgos**:
- Usuario siente que "algo falta" al no ver opciones
- Necesidad de tutorial/tooltips iniciales

**Order**: Después de Fases 3-6 (todas las interacciones deben estar listas primero)
- Después: TreePage → + Botón → Modal minimal → 2 campos → Guardar
- Información después: Fechas, biografía, notas capturarse después

**Campos obligatorios mínimos**:
1. Nombre (obligatorio)
2. Foto (opcional: arrastrar/soltar o omitir)

**Información adicional post-creación**:
- Fechas, lugar, biografía, notas - accesibles después de guardar

**Componentes a modificar**:
- `src/shared/components/AddFamilyMemberModal.tsx` - Rediseño minimal
- `src/pages/TreePage.tsx` - Botón + en vista inicial

**Riesgos**:
- Usuarios poderán querer añadir toda la información de una vez
- Necesidad de educación: "puedes añadir más detalles después"

**Order**: Después de o paralelo a Fase 5
- Acciones: [Editar], [Añadir hijo], [Añadir padre], [Añadir madre], [Añadir pareja], [Ver detalles]
- Desaparece al hacer clic fuera
- Animación 150ms

**No mostrar formularios completos**:
- Flujo: Persona → Menú → [Editar] → Modal minimal → Guardar → Listo
- Modal minimal: solo nombre + foto opcional + guardar
- Información adicional (fechas, biografía) después de guardar

**Componentes a modificar**:
- `src/shared/components/nodes/FamilyNode.tsx` - Agregar menú contextual
- `src/pages/PersonPage.tsx` - Transformar a modo ver detalles
- `src/shared/components/AddFamilyMemberModal.tsx` - Simplificar

**Riesgos**:
- Descubribilidad del menú contextual (necesita tooltips iniciales)

**Order**: Después de Fase 4
- Nombre texto limpio, secundario a la imagen
- Sin badges de generación innecesarios
- Bordes suaves (radius-xl)
- Sombras ligeras (shadow-sm)
- Estados: hover (scale 1.02 + sombra), selected (scale 1.05 + shadow-lg)

**Componentes a modificar**:
- `src/shared/components/nodes/FamilyNode.tsx` - Rediseño completo

**Riesgos**:
- Usuarios que dependen de badges de generación/estado
- Información antes visible ahora requiere hover para ver

**Order**: Después de Fase 3
- Drag canvas (arrastrar fondo vacío)
- Zoom suave (200-300ms, desde posición cursor)
- Zoom con rueda (incremental, Shift+ruedo más rápido)
- Zoom táctil (pinch to zoom)
- Centrado automático al seleccionar nodo
- Mini animaciones fluidas (150ms easing)

**Componentes clave**:
- `src/shared/components/ReactFlowTree.tsx` - Quitar controles permanentes
- `src/pages/TreePage.tsx` - Estado inicial minimal, controles contextuales

**Riesgos**:
- Usuarios acostumbrados a controles permanentes pueden sentirse perdidos
- Necesidad de tooltips educativos iniciales

**Order**: Después de Fase 2 (para tener filosofía definida)

### FASE 1: Auditoría Completa
**Estado**: Documentado en `docs/redesign/phase-1-audit.md`

**Qué se hizo**:
- Analizó arquitectura actual (React, TypeScript, Vite, IndexedDB, React Flow)
- Documentó sistema de componentes (TreePage, ReactFlowTree, FamilyNode, PersonPage)
- Identificó flujo principal de usuario
- Encontró componentes de ruido visual (TreeToolbar, AppearanceControls, TemplateGallery)
- Detectó elementos duplicados (estado localStorage vs. React state)
- Identificó paneles innecesarios siempre visibles
- Documentó formularios extensos (AddFamilyMemberModal, PersonProfile)
- Señaló controles permanentes que deberían ser contextuales

**Impacto**: Base informada para todas las fases siguientes.

---

### FASE 2: Nueva Filosofía de Interfaz
**Estado**: Documentado en `docs/redesign/phase-2-filosofia.md`

**Principios**:
1. Árbol ocupa mínimo 85% de pantalla
2. Eliminar elementos visibles que no se utilizan constantemente
3. Acciones contextuales solo al seleccionar una persona
4. Priorizar fotografías sobre texto
5. Reducir carga cognitiva
6. No mostrar configuraciones avanzadas en vista principal

**Impacto**: Establece la dirección visual para todas las fases siguientes.