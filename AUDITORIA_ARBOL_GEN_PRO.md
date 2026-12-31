# Auditoría integral de ARBOL-GEN-PRO

Fecha de auditoría: 30 de diciembre de 2026
Alcance: revisión del repositorio, arquitectura, modelo genealógico, persistencia, autenticación, sincronización, exportación, PWA, experiencia móvil y pruebas disponibles.

## 1. Arquitectura encontrada

### Tecnologías principales

- React 19 y TypeScript.
- Vite 8.
- React Router 7.
- Zustand para estado global.
- Dexie/IndexedDB para persistencia local offline-first.
- Supabase para autenticación, PostgreSQL y sincronización.
- `vite-plugin-pwa` y Workbox para instalación y caché PWA.
- React Flow como motor disponible, aunque la vista principal ilustrada es una implementación propia.
- Vitest, Testing Library y jsdom para pruebas.
- Oxlint para comprobaciones estáticas.

### Organización

La aplicación está organizada en:

- `src/pages`: rutas y páginas de alto nivel.
- `src/features`: lógica por dominios: personas, árbol, fotografías, exportación y relaciones.
- `src/core`: base de datos, sincronización, Supabase, respaldo y auditoría.
- `src/shared`: componentes de UI, utilidades, diseño y hooks.
- `src/store.ts`: estado global Zustand y operaciones principales.
- `supabase/migrations`: esquema PostgreSQL, RLS y funciones de pertenencia.
- `supabase/functions`: Edge Functions `sync` y `pull`.
- `docs`: documentación histórica y técnica.

### Flujo de datos

1. Los componentes leen el estado desde Zustand.
2. La carga inicial obtiene árboles, personas, relaciones, eventos y fotografías desde Dexie.
3. Las mutaciones pasan por repositorios y se guardan junto con una operación en `syncOutbox`.
4. `SyncEngine` procesa operaciones pendientes, reintenta fallos y confirma cambios contra Supabase.
5. `pullChanges` incorpora cambios remotos y respeta operaciones locales pendientes.
6. Los conflictos se marcan como bloqueados y cuentan con snapshots locales.

## 2. Funcionalidades existentes

### Confirmadas por el código

- Árboles múltiples y selección del árbol activo.
- Creación y carga local de personas.
- Relaciones almacenadas en Dexie.
- Validación básica de persona, árbol y relación.
- Prevención básica de relaciones consigo mismas y ciclos genealógicos.
- Fechas parciales con año, mes, día, cualificadores y rangos.
- Estado vivo, fallecido o desconocido.
- Nacimiento, fallecimiento, lugares, profesión, cualidades, biografía y notas en el modelo.
- Fotografías principales y galería local con blobs optimizados.
- Eliminación lógica y desvinculación de relaciones, eventos y fotografías.
- Cola persistente de sincronización con reintentos y dependencias.
- Recuperación de operaciones `in_flight` después de reinicios.
- Resolución manual de conflictos y snapshots.
- Row Level Security en Supabase.
- Membresías y invitaciones con roles técnicos.
- Registros, inicio de sesión, cierre de sesión y recuperación de contraseña con Supabase.
- Sesión persistente en el navegador.
- Trabajo local sin autenticación remota.
- PWA instalable.
- Vista ilustrada de árbol con zoom, impresión y tarjetas seleccionables.
- Vista de familia con búsqueda, filtros y vista de cuadrícula/lista.
- Ficha de persona con familia cercana, eventos y álbum.
- Respaldo local completo que incluye fotografías binarias.
- Importación de respaldo con validación estructural.
- Exportación simple a JSON y GEDCOM.
- Registro de auditoría y change log.
- Pruebas unitarias e integrales relevantes.

### Existentes solo parcialmente

- Registro de colaboradores e invitaciones: existe el modelo y RLS, pero no hay un flujo completo de invitaciones en la interfaz.
- Compartir: la interfaz muestra que esta función está próximamente.
- OAuth de Google: no hay implementación de inicio de sesión OAuth en el código revisado.
- PDF/PNG compartible: solo existe impresión del árbol y de fichas mediante `window.print`; no hay generación ni descarga directa de PDF/PNG.
- Importación GEDCOM: existe un botón opcional en componentes de cabecera, pero no está conectado a un flujo funcional en las rutas actuales.
- Contracción/expansión de ramas: no se encontró en la vista principal.
- Centro de la vista en una persona: el árbol usa una raíz visual inicial, pero no incorpora controles funcionales de centro progresivo.
- Familiares indirectos: se calculan parentescos derivados; desde la ficha ya se pueden vincular tíos/tías y primos/primas existentes mediante padre/madre o tío/tía de referencia. La creación de nuevos familiares indirectos y otros grados sigue pendiente.

## 3. Problemas confirmados

### Integridad y modelo

1. [src/core/db/schema.ts](src/core/db/schema.ts) permite dos representaciones distintas de relaciones: `personId/relativeId` y `person1Id/person2Id`. El repositorio local normaliza esos formatos para comprobar duplicados y orientación padre/hijo, pero el contrato de almacenamiento sigue sin estar unificado.
2. [src/features/family-tree/components/HeirloomTree.tsx](src/features/family-tree/components/HeirloomTree.tsx) contiene lógica compleja de layout que muta `visited` y agrupa parejas; no existe todavía una separación probada del cálculo genealógico y el dibujo.
3. Las escrituras locales por [src/core/db/repositories.ts](src/core/db/repositories.ts) rechazan duplicados y ciclos. [src/core/backup/dataBackup.ts](src/core/backup/dataBackup.ts) valida reemplazos y combinaciones antes de escribir, y [src/core/sync/pullClient.ts](src/core/sync/pullClient.ts) y [src/core/sync/conflictResolution.ts](src/core/sync/conflictResolution.ts) rechazan relaciones remotas inválidas. No se reparan automáticamente relaciones antiguas; una combinación puede detenerse si el árbol afectado ya contiene inconsistencias.
4. [src/shared/utils/validation.ts](src/shared/utils/validation.ts) normaliza la filiación en un grafo padre→hijo para detectar ciclos y duplicados. [src/core/sync/syncEngine.ts](src/core/sync/syncEngine.ts) revisa también operaciones antiguas antes de enviarlas, las conserva en error si son inválidas y las reintenta tras corregir el vínculo local. La clasificación sigue basada en el texto del tipo y no representa explícitamente adopción u otras variantes genealógicas.
5. El modelo y la ficha ya incluyen segundo nombre y apodo; todavía faltan acciones completas para lugares y algunos datos históricos.
6. No se detectan automáticamente personas duplicadas por nombre. La ficha permite vincular familiares directos y hermanos existentes; tíos/tías se conectan como hermanos de un padre/madre y primos/primas como hijos de un tío/tía elegido. No se deben inferir padres compartidos para esos vínculos.

### Sincronización y respaldo

1. [src/core/backup/dataBackup.ts](src/core/backup/dataBackup.ts) ofrece combinación conservadora de registros ausentes y mantiene el reemplazo total como acción explícita. La vista previa resume conflictos; una relación inválida bloquea la operación elegida antes de escribir.
2. Las operaciones confirmadas y el resto de datos locales se respaldan, lo cual es conservador, pero no garantiza que una cuenta remota distinta pueda importar sin mezclar identidades.
3. [src/core/sync/pullClient.ts](src/core/sync/pullClient.ts) conserva el cursor aunque existan filas locales pendientes; omite la fila remota solo mientras exista una operación pendiente para esa entidad.
4. [src/core/sync/syncEngine.ts](src/core/sync/syncEngine.ts) marca una operación como exitosa tras `applied` o `alreadyProcessed`, pero existe más trabajo entre los estados local/remoto que debe resolverse antes de declarar toda la sincronización consolidada.
5. El indicador visual necesita distinguir siempre “sin sesión”, “offline”, “pendiente real”, “fallido”, “bloqueado” y “sincronizado”. El motor ya clasifica estados, pero varios puntos de UI todavía muestran acciones remotas como disponibles sin señalar su dependencia.

### Autenticación y autorización

1. [src/pages/AuthPage.tsx](src/pages/AuthPage.tsx) incluye Google OAuth además de correo/contraseña y recuperación; su activación depende de la configuración del proveedor en Supabase/Google, y MFA TOTP sigue pendiente.
2. Supabase ya es el proveedor adecuado; no se debe sustituir por otro servicio.
3. Los datos locales existentes no se migran explícitamente a una cuenta mediante un asistente ni se registra una asociación de árbol local a una cuenta.
4. Las políticas RLS permiten propietarios y miembros según el esquema existente, pero el flujo administrativo de cambiar roles o revocar acceso no está conectado completamente en la interfaz.

### Experiencia de usuario

1. La miniatura de familiares ya usa la URL completa de fotografía en [src/pages/FamilyPage.tsx](src/pages/FamilyPage.tsx); la corrección tiene una prueba de regresión.
2. [src/features/family-tree/components/ReactFlowTree.tsx](src/features/family-tree/components/ReactFlowTree.tsx) devuelve `null` y no es el visualizador activo.
3. Varias vistas contienen componentes duplicados o variantes antiguas y nuevas de botones, tarjetas, layouts y nodos. Esto puede afectar consistencia visual y mantenimiento.
4. Hay pestañas y componentes preparados para recuerdos, documentos y fotos, pero no toda la superficie está conectada a acciones completas.
5. La ficha permite vincular familiares directos y hermanos ya existentes. También vincula tíos/tías y primos/primas existentes mediante un intermediario explícito; los nuevos registros indirectos y otros grados aún necesitan un flujo guiado.

### Exportación

1. [src/features/export/exportService.ts](src/features/export/exportService.ts) exporta GEDCOM básico, pero no documenta ni conserva adopciones, fechas aproximadas, separaciones, múltiples parejas, cualidades ni fotografías.
2. La implementación GEDCOM asigna HUSB/WIFE a parejas sin considerar sexo, no confirmado por nombres ni género. Esto puede representar familias de manera incorrecta.
3. No se encontró una generación real de PDF o PNG recortada correctamente; la impresión depende del navegador.
4. El respaldo JSON sí incluye fotos locales por blobs, lo cual es una fortaleza, pero el tamaño está limitado a 100 MB y no existe informe de elementos omitidos.

### Calidad y construcción

La auditoría inicial comprobó:

- 25 archivos de pruebas ejecutados.
- 107 pruebas aprobadas.
- Build de producción exitoso.
- Lint sin errores y con advertencias.
- Build PWA exitoso.
- Advertencia de bundle principal mayor de 500 kB.
- No se ejecutaron pruebas reales de navegador móvil ni accesibilidad con herramientas automatizadas.

Tras las mejoras incrementales del 30 de diciembre de 2026: 30 archivos y 130 pruebas aprobadas; build de producción exitoso. El lint sigue sin errores, con advertencias existentes, y el bundle principal continúa por encima de 500 kB.

## 4. Riesgos técnicos

### Altos

- Sobrescritura accidental al restaurar respaldos, por reemplazo completo de todas las tablas.
- Mezcla de datos locales con cuentas remotas si la asociación local no se diseña antes de sincronizar.
- Representación ambigua de relaciones debido a dos formatos históricos.
- Importación/exportación incorrecta de relaciones genealógicas, especialmente cuando una persona tiene varias parejas.
- Duplicación de familiares al vincular personas existentes.
- Pérdida visual o incorrecta interpretación de fotos debido a URLs mal construidas.
- Confusión de géneros en GEDCOM o UI si se deriva a partir del nombre o se usa HUSB/WIFE.

### Medios

- Código muerto o componentes duplicados hacen que cambios futuros se aplicen a superficies equivocadas.
- Bundle principal grande puede afectar carga en celulares de gama baja.
- Restauración binaria limitada a 100 MB sin compresión ni empaquetado con progreso.
- Falta de pruebas de permisos RLS fuera de lógica local.
- Falta de pruebas de navegador para zoom táctil, impresión y paneles móviles.

### Bajos o pendientes de medición

- Rendimiento en árboles extensos.
- Comportamiento del layout con ciclos maliciosos o datos corruptos.
- Compatibilidad real con GEDCOM de terceros.
- Alcance de caché PWA para fotos remotas.

## 5. Componentes reutilizables

Fortalezas que conviene preservar:

- Repositorios de Dexie y operación local transaccional.
- `SyncOperation`, `SyncEngine`, `syncClient` y `pullClient`.
- Esquema y migraciones Dexie.
- Validación parcial de fechas.
- Soft delete y política de desvinculación.
- RLS y funciones de membresía de Supabase.
- Respaldo JSON con blobs.
- Componentes visuales existentes: `ButtonV2`, `InputV2`, `Modal`, `Drawer`, `CardV2`, `PremiumLayout`.
- `HeirloomTree` como visual principal.
- Ficha de persona y secciones de recuerdos.
- PWA configurada con caché offline.
- Infraestructura de pruebas con 107 pruebas existentes.

## 6. Mejoras recomendadas

### Modelo

- Consolidar relaciones en un único contrato normalizado: una relación de filiación y una relación de pareja, sin inferir grado salvo cálculos derivados.
- Agregar tipo de filiación: biológica, adoptiva, de crianza o desconocida.
- Agregar estado y tipo de pareja: cónyuge, pareja, separada, excónyuge o desconocida.
- Agregar segundo nombre, apodo, profesión, cualidad, pasatiempos, lugar de fallecimiento y fechas aproximadas al formulario.
- Añadir un motor de parentesco derivado con acceso limitado y memoizado.

### Seguridad

- Mantener Supabase como proveedor existente.
- Asociar explícitamente datos locales a una cuenta sin borrarlos.
- Introducir una pantalla de verificación de conflicto antes de vincular árboles locales y remotos.
- Completar el flujo de invitaciones y revocación.
- Validar permisos a nivel de repositorio local y RLS remoto.

### UX

- Corregir primero fotos y acciones visibles.
- Mantener el diseño de álbum familiar, con tipografía legible y botones grandes.
- Reemplazar modales internos para formularios largos por secciones cortas.
- Agregar acciones directas de agregar padre/madre, hijo/hija, hermano/hermana y pareja desde la persona.
- Agregar flujo diferenciado para familiares indirectos.
- Permitir explorar antepasados/descendientes sin mostrar toda la familia a la vez en móvil.

### Exportación

- Separar exportación de respaldo de exportación compartible.
- Implementar PNG con límites de lienzo y recorte seguro.
- Implementar PDF mediante impresión preparada o una librería solo si el resultado de impresión no cumple requisitos móviles.
- Convertir GEDCOM a un formato separado y documentar campos no representables.
- Crear una vista previa y confirmación antes de restaurar.

## 7. Dependencias entre funcionalidades

1. Autenticación segura depende de mantener y probar el proveedor Supabase existente.
2. Membresías, compartir e invitaciones dependen de permisos y RLS consolidados.
3. Asociación de datos locales a una cuenta depende de un modelo de propiedad por árbol y reglas de migración.
4. Parentescos indirectos dependen de relaciones básicas normalizadas.
5. PDF/PNG dependen de un layout estable y una versión exportable del árbol.
6. GEDCOM depende de un modelo normalizado y de documentación de adopción, parejas y fechas parciales.
7. Restauración segura depende de validación, detección de conflictos y estrategia de fusión.
8. Sincronización colaborativa depende de que cada mutación conserve identificadores y versiones consistentes.

## 8. Plan de implementación priorizado

### Bloque 0 — estabilización antes de ampliar

1. Corregir la URL de fotografía en `FamilyPage`.
2. Eliminar `as any` de operaciones genealógicas donde sea posible.
3. Definir y probar el contrato único de relaciones.
4. Crear pruebas de relaciones complejas y nombres idénticos.
5. Añadir migraciones Dexie para campos nuevos sin destruir datos.

### Bloque 1 — ficha y creación de familiares

1. Segundo nombre y apodo ya están incluidos en la ficha; faltan controles para lugares de nacimiento/fallecimiento y algunos campos históricos.
2. Separar datos personales, fechas, recuerdos y relaciones.
3. Mejorar acciones directas desde una persona.
4. Vincular desde la ficha a una persona existente del mismo árbol para evitar duplicarla (implementado para padre/madre, hijo/a, pareja, hermanos, tíos/tías y primos/primas).

### Bloque 2 — modelo genealógico completo

1. Tipos de filiación y pareja.
2. Prevención de ciclos y duplicados en escrituras locales, respaldos y entradas de sincronización (protección básica implementada); falta auditar operaciones antiguas y completar el modelo de tipos.
3. Motor de parentescos derivados (base implementada; ampliar cobertura y presentación).
4. Flujos guiados para crear familiares indirectos y registrar otros grados con intermediarios explícitos.

### Bloque 3 — confiabilidad y asociación de cuentas

1. Migración controlada de datos locales a una cuenta.
2. Indicadores detallados de sincronización.
3. Restauración con vista previa, detección de conflictos y fusión.
4. Pruebas de RLS y permisos.

### Bloque 4 — colaboración y privacidad

1. Invitaciones.
2. Administración de roles.
3. Revocación de acceso.
4. Enlaces de lectura controlados.
5. Controles de privacidad para personas vivas.

### Bloque 5 — exportaciones compartibles

1. PNG.
2. PDF.
3. GEDCOM robusto.
4. Compartir mediante Web Share API y descarga alternativa.

### Bloque 6 — pulido y accesibilidad

1. Navegación móvil progresiva.
2. Contracción/expansión y exploración por persona.
3. Pruebas táctiles, teclado y contraste.
4. Optimización de bundle y layout.

## Plan técnico recomendado

Mantener React, TypeScript, Dexie, Supabase y React Flow solo como motor disponible sin reescribir la aplicación. El trabajo inicial debe ocurrir en una unidad pequeña y verificable: corregir un defecto confirmado, consolidar tipos y agregar pruebas antes de aumentar alcance visual.

## Primera tarea de bajo riesgo recomendada

**Continuar con las relaciones familiares explícitas sin alterar filiación ni pareja.**

Archivos afectados principalmente:

- `src/pages/FamilyPage.tsx`
- `src/store.ts`

Cambio realizado:

- Añadir la acción para crear o vincular hermanos existentes desde la ficha.
- Tratar los vínculos explícitos como simétricos al detectar parentescos y duplicados.
- Mostrar una conexión diferenciada entre hermanos explícitos en el árbol.
- Añadir pruebas de flujo de ficha, parentesco y duplicados.

Esta tarea no requiere decisiones arquitectónicas pendientes y corrige un defecto comprobado sin modificar datos ni infraestructura.
