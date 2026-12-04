# FASE 1: AUDITORÍA COMPLETA DEL PROYECTO ARBOL-GEN-PRO

## 1. Arquitectura Actual

### Capas de la Aplicación:
- **Presentación (UI)**: React Components, React Flow para visualización del árbol
- **Lógica de Negocio**: Person Manager, Tree Manager, Sync Engine, Storage Strategy
- **Persistencia**: IndexedDB (local), Dexie.js ORM, Cloudflare R2 (remoto)
- **Capa PWA**: Service Worker con Workbox, Manifest.json, Cache de recursos

### Patrones de Diseño:
- **Result Pattern**: Tipos Result<T, E> para manejar operaciones
- **Entity Pattern**: BaseEntity con id, createdAt, updatedAt
- **Operation Pattern**: Cola de sincronización con SyncOperation

### Flujo de Datos:
1. Usuario edita → componente emite mutación local (optimistic update)
2. Mutación guardada → IndexedDB (Dexie) en transacción única
3. Sync Engine → envía a cola syncOutbox
4. Edge Function → valida permisos, idempotencia y versión
5. Conflicto? → resolución manual obligatoria
6. Respuesta → actualización syncStatus y serverVersion

---

*Parte 1 de 5 - Continuará en siguientes escrituras*
﻿

## 2. Sistema de Componentes

### Componentes Principales Actuales:
- **TreePage**: Contenedor principal con header, controles de apariencia, y árbol
- **ReactFlowTree**: Visualización usando react-flow (siempre grid/radial layout)
- **FamilyNode**: Nodo de persona (card con foto, nombre, fecha, estado)
- **PersonPage**: Perfil completo con todos los datos
- **HomePage**: Página de bienvenida con árboles y estadísticas
- **PersonProfileContainer**: Contenedor de perfil de persona

### Componentes de Interfaz:
- **PremiumLayout**: Layout wrapper con sidebar
- **PremiumHome**: Homepage con estadísticas y acciones rápidas
- **TreeToolbar**: Barra de herramientas con múltiples botones visibles
- **AppearanceControls**: Controles de estilo siempre visibles
- **TreeTemplateGallery**: Galería de estilos de árbol

### Componentes de Formulario:
- **AddFamilyMemberModal**: Modal para agregar familiares
- **PersonProfileContainer**: Formulario/profile de persona

---

*Parte 2 de 5 - Continuará en siguientes escrituras*


## 3. Flujo Principal de Usuario

1. **Abrir aplicación** → HomePage con selector de árboles
2. **Seleccionar árbol** → TreePage con vista del árbol genealógico
3. **Navegar por árbol** → Click en nodo → PersonPage o navegación dentro del árbol
4. **Agregar persona** → Modal/formulario AddFamilyMember
5. **Ver detalles** → PersonPage con información completa
6. **Modificar configuración** → AppearanceControls para cambiar estilo

---

*Parte 3 de 5 - Continuará en siguientes escrituras*

## 4. Componentes que Generan Ruido Visual

### Alta Prioridad:
1. **TreeToolbar** - 6+ botones siempre visibles: "Agregar", "Buscar", "Configuración", etc.
2. **AppearanceControls** - 6 toggles siempre visibles: showPhotos, showDates, showRelationships, showLabels, showGrid, showConnections
3. **TreeTemplateGallery** - Galería de estilos siempre presente en la sidebar
4. **PersonCard** - Múltiples elementos por persona:
   - Border color por género (sutil pero innecesario)
   - Badge "G{número}" de generación
   - Indicador de estado (vivo/fallecido)
   - Fecha de nacimiento/muerte
   - Usuario con imagen placeholder

### Media Prioridad:
5. **ReactFlowControls** - Controles de zoom, fit view, minifunción siempre en la esquina
6. **MiniMap** - Siempre visible en pantallas lg+
7. **Header stats** - "X de Y miembros" siempre visible en TreePage

### Baja Prioridad:
8. **PersonProfileContainer** - Formulario completo visible en PersonPage
9. **SideNav/PremiumLayout** - Sidebar con navegación persistente


## 5. Elementos Duplicados

### Repetición de Conceptos:
- **Fecha de nacimiento/muerte**: Aparece en PersonCard (como dateRange) y podría duplicarse en PersonPage
- **Estilo de árbol**: Guardado en localStorage vs. estado de React state (draftStyleId/appliedStyleId duplicados)
- **Contadores de árboles**: Contados tanto en HomePage.store como en TreePage state
- **Opciones de vista**: showPhotos/showDates etc. duplicados entre TreePage state y localStorage

### Mismos Componentes con Props Diferentes:
- **FamilyNode** recibe showPhotos, showDates, showLabels - mismos controles repetidos
- **ReactFlowTree** tiene controles internos + AppearanceControls externos

---

*Parte 5 de 5 - Continuará en siguientes escrituras*
---

*Parte 4 de 5 - Continuará en siguientes escrituras*

## 6. Paneles Innecesarios (Siempre Visibles)

## 7. Formularios Extensos

## 8. Controles Permanentes que Podrían Ser Contextuales

## 9. RECOMENDACIONES FASE 1

1. **Reducir visibilidad** de controles de vista de 6 toggles a estados contextuales
2. **Eliminar permanentemente** AppearanceControls y TreeToolbar visibles
3. **Fusionar** estado de localStorage con state de React para eliminar duplicados
4. **Mover** formularios extensos a modales que aparecen solo cuando se necesitan
5. **Transformar** la visualización del árbol de "grid fijo" a "lienzo infinito" con pan/zoom
6. **Rediseñar** PersonCard para ser mínima: foto + nombre, sin badges innecesarios
7. **Simplificar** PersonPage a modo exploración primero, detalles en tooltip

---

**Hallazgo Crítico**: La interfaz actual está diseñada para "administrar registros" en lugar de "explorar un árbol visual". Cada componente muestra información y controles que pertenecen a una pantalla de gestión de bases de datos, no a una experiencia de exploración familiar.

---

*Parte 9 de 5 - Fin de la auditoría Fase 1*

### Siempre Visibles que Deberían Ser Contextuales:
1. **Controles de zoom/pan del árbol** - Deberían aparecer al pasar el mouse o usar gestos
2. **Botones de navegación (ascendente/descendente)** - Aparecer al seleccionar un nodo
3. **Opciones de vista (fotos/fechas/etiquetas)** - Deberían aparecer al hover/seleccionar
4. **Barra de herramientas del árbol** - Acciones principales solo al tener un nodo seleccionado
5. **Barra de estado** - Información del árbol solo cuando hay selección

### Controles que Deben Permanecer (uso constante):
- **Búsqueda** - Siempre necesaria
- **Agregar nodo** - Acción principal frecuente
- **Menú de perfil** - Cuando usuario está autenticado

---

*Parte 8 de 5 - Continuará en siguientes escrituras*

### Formularios Completos Siempre Visibles:
1. **AddFamilyMemberModal**: 
   - Nombre y apellido del nuevo familiar
   - Selección de padre/madre
   - Sexo del nuevo familiar
   - Relación con el árbol

2. **PersonProfilePage/Container**:
   - Datos personales (nombre, apellido, fecha nacimiento, fecha fallecimiento)
   - Biografía y notas
   - Fotos múltiples
   - Relaciones (padres, hijos, pareja)
   - Información de sincronización

### Creación de Persona (flujo actual):
```
TreePage → AddFamilyMemberModal → Person form → Save → Tree update

---

*Parte 7 de 5 - Continuará en siguientes escrituras*

1. **TreeToolbar** - Botones de "Agregar familiar", "Buscar", "Limpiar filtros" visibles constantemente
2. **AppearanceControls** - Todos los toggles de vista visibles sin necesidad
3. **TreeTemplateGallery** - Selección de estilo siempre disponible
4. **Header de TreePage** - Estadísticas y título permanentemente visibles
5. **ReactFlow Controls** - Herramientas de navegación (zoom, fit, minifunción) siempre en esquina
6. **MiniMap** - Mini mapa siempre en esquina inferior derecha (solo desktop)

---

*Parte 6 de 5 - Continuará en siguientes escrituras*