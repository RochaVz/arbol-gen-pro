# FASE 5: EDICIÓN CONTEXTUAL

Eliminar la dependencia de grandes formularios visibles. Cuando se selecciona una persona, mostrar menú flotante contextual.

## Acciones del Menú Contextual

Al seleccionar una persona, mostrar menú flotante con las siguientes opciones:

### Acciones Principales:
1. **Editar** - Abrir formulario minimal en modal/panel deslizante
2. **Añadir hijo** - Crear nueva persona con relación padre-hijo
3. **Añadir padre** - Crear nueva persona con relación padre-hijo
4. **Añadir madre** - Crear nueva persona con relación madre-hijo
5. **Añadir pareja** - Crear nueva persona con relación de pareja
6. **Ver detalles** - Panel lateral o vista expandida con información completa

### Comportamiento:
- Menú aparece sobre el nodo seleccionado
- Desaparece al hacer clic fuera
- Animación de entrada/salida de 150ms
- Teclado: ESC para cerrar, Enter para seleccionar

## No Mostrar Formularios Completos Hasta Que Sean Necesarios

### Flujo de edición actual:
```
PersonCard click → PersonProfilePage (formulario completo) → Editar todos los campos → Guardar
```

### Flujo de edición nuevo:
```
PersonCard click → Menú contextual → [Editar] → Modal minimal con solo campos modificables → Guardar
```

### Modal minimal de edición:
Solo campos editables visibles:
- Nombre (siempre visible)
- Foto (botón cambiar, opcional)
- Fecha de nacimiento (collapse/expand)
- Biografía (opcional, collapse por defecto)

### Información adicional (después de guardar):
- Fechas, lugar, biografía, notas
- Capturarse en modo "ver detalles" o al hacer click "Editar" nuevamente
- Reducir fricción: solo lo esencial primero

## Priorizar Interacción Directa

### Editado directo en el canvas:
- Click doble en nombre → editar texto inline
- Arrastar foto para reemplazar
- Click en relación → añadir nuevo conexión

### Inspirado en:
- **Canva**: Selección y edición de elementos directamente
- **Figma**: Propiedades del elemento en panel lateral, no formulario completo
- **Miro**: Tarjetas interactivas con acciones contextuales

---

## DISEÑO DEL MENÚ CONTEXTUAL

```
Cuando nodo está seleccionado:

                       +--------------------------+
                       |  ✓ Editar   Añadir hijo  |
                       |  ✓ Añadir padre Añadir madre|
                       |  ✓ Añadir pareja Ver detalles|
                       +--------------------------+
                          ^ Menú aparece sobre nodo
                          |
                       [Nodo seleccionado]
                       
                       Al hacer clic fuera → menú desaparece
```

## IMPLEMENTACIÓN TÉCNICA

### Componentes a modificar:
1. **FamilyNode** - Agregar estado `selected`, menú contextual onClick
2. **ReactFlowTree** - Manejar selección global, cerrar menús al hacer clic fuera
3. **TreeToolbar/AppearanceControls** - Eliminar o hacer contextuales
4. **PersonProfileContainer** - Transformar a modal minimal

### Estados necesarios:
```typescript
interface NodeState {
  selected: boolean;
  showingContextMenu: boolean;
  contextMenuPosition: { x: number; y: number };
}
```

### Eventos:
- onNodeSelect → abrir menú contextual, cerrar otros menús
- onContextMenuClick → ejecutar acción (editar, añadir, etc.)
- onOutsideClick → cerrar menú contextual

---

**IMPACTO**: Los usuarios ya no se sienten abrumados por formularios completos. La edición es incremental y el menú aparece solo cuando se necesita.

**RIESGOS**: 
- Descubribilidad del menú contextual (necesita tooltips iniciales)
- Flujo de trabajo diferente a lo esperado
- Validaciones de formularios en contexto vs. formulario completo