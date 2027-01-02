# Arquitectura simplificada

## Estado actual

ARBOL-GEN-PRO funciona como una aplicación local-first:

- React, TypeScript y Vite forman la interfaz.
- Dexie e IndexedDB conservan árboles, personas, relaciones, eventos y fotografías.
- Los stores están divididos por dominio: árbol, persona y UI.
- Un único `AppLayout` contiene la navegación y el encabezado.
- Tailwind aporta los estilos de la interfaz.
- La PWA conserva recursos locales mediante Workbox.
- Supabase es opcional y solo se usa para autenticación y descarga manual de invitaciones.

## Flujo de datos

```text
UI -> store de árbol/persona/UI -> repositorio Dexie -> IndexedDB
                                      |
                                      -> respaldo JSON exportable/importable
```

Las páginas no gestionan sincronización automática. Las invitaciones pueden descargar un árbol compartido mediante `src/core/sync/pullClient.ts`, pero no existe cola persistente, realtime, resolución automática de conflictos ni motor de sincronización activo.

## Stores

- `src/store/treeStore.ts`: árboles y árbol activo.
- `src/store/personStore.ts`: personas, relaciones, eventos, fotos y fotografías locales.
- `src/store/uiStore.ts`: estado visual, modo oscuro y notificaciones.

## Persistencia

Las operaciones CRUD pasan por los repositorios de `src/core/db/repositories.ts` y Dexie mantiene los datos disponibles sin conexión.

Los respaldos completos pueden exportarse e importarse desde Configuración en JSON. También existe exportación GEDCOM para el árbol activo.
