# FASE 7: MODO EXPLORACIÓN

Crear experiencia de navegación inmersiva. Al abrir la aplicación: mostrar únicamente:
- Árbol
- Botón agregar
- Búsqueda
- Centrar árbol

Todo lo demás debe estar oculto. Las herramientas aparecen únicamente cuando son requeridas.

## Estado de Apertura Inicial

### Lo que se muestra al abrir la app:

```
+------------------------------------------+
|  ARBOL-GEN-PRO                           |
|                                        |
|  ◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼◼   |
|                                        |
|  [ BUSCAR ... ]                          |
|                                        |
|                                        |
|           ↑ Árbol centrado               |
|           (gran espacio vacío)           |
|                                        |
|          [ + Agregar familiar ]          |
+------------------------------------------+
```

### Elementos ocultos por defecto:
- AppearanceControls (controles de estilo)
- TreeToolbar (barra de herramientas completa)
- TemplateGallery (galería de estilos)
- SideNav (sidebar de navegación)
- Header de estadísticas
- Menús laterales

### Elementos visibles (mínimos):
1. **Título/aplicación** - ARBOL-GEN-PRO (sutil, posiblemente ocultable)
2. **Árbol visual** - Ocupa espacio principal
3. **Búsqueda** - Siempre accesible para encontrar personas
4. **Botón Agregar** - Para crear nuevo familiar
5. **Centrado del árbol** - El árbol se centra automáticamente

## Cómo Aparecen las Herramientas

### Cuando el usuario necesita una acción:

1. **Hover/swipe en área vacía** - Revela controles temporales
   - Ej: pasar mouse sobre fondo → aparecen botones de zoom, agregar
   - Ej: swiper en móvil → aparecer gestos disponibles

2. **Seleccionar un nodo** - Menú contextual aparece
   - Opciones: editar, añadir relaciones, ver detalles
   - Desaparece al hacer clic fuera

3. **Presionar botón +** - Modal minimal de agregar familiar
   - Aparece centrado, enfoque en campo nombre

4. **Atajo de teclado** - Para power users
   - `?` → mostrar atajos disponibles
   - `n` → nuevo familiar
   - `e` → editar seleccionado
   - `f` → enfoque en búsqueda

### Ejemplo de descubrimiento progresivo:

```
Apertura primera vez:
  → Usuario ve árbol centrado + botón +
  → Si pasa mouse → aparecen sugerencias sutiles
  → Si hace clic en nodo → menú contextual
  → Si presiona ? → muestra atajos

Después de 5 minutos de uso:
  → Usuario conoce gestos básicos
  → Interfaz más fluida, menos elementos visibles
  → Accesos directos más usados aparecen por defecto
```

## Validación para Adultos Mayores (Fase 8)

### Consideraciones iniciales:
- Mínimo texto en pantalla
- Botones grandes y con suficiente espacio táctil
- Nombres de acciones claros y descriptivos
- Sin menús anidados complejos
- Flujo lineal: siempre hay un "siguiente paso" obvio

---

## IMPLEMENTACIÓN

### Cambios en TreePage:
1. **State initial**: Mostrar solo árbol, búsqueda, botón +
2. **Conditional rendering**: Los controles solo aparecen por interacción
3. **Keyboard shortcuts**: Atjos básicos para navegación
4. **Gestos táctiles**: Para dispositivos touch

### Cambios en FamilyNode:
1. **Click sencillo** → select node, mostrar menú contextual
2. **Click doble** → edición inline de nombre
3. **Hover** → elevación suave, sombra aumentada

### Cambios en ReactFlowTree:
1. **Controles ocultos por defecto**
2. **Appear on hover** - fondo del canvas revela controles
3. **No mostrar miniMapa** por defecto (solo modo poder user)

---

**IMPACTO**: Al abrir la aplicación, el usuario siente que está "entrando a un álbum familiar", no "abriendo un gestor de bases de datos". La experiencia es limpia, familiar y no intimidatoria.

**RIESGOS**: 
- Usuarios poderán sentir que "algo falta" al no ver opciones
- Necesidad de tutorial/tooltips iniciales
- Power users podrían sentirse limitados inicialmente
- Descubrir funciones ocultas requiere exploración