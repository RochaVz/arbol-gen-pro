# FASE 6: SIMPLIFICACIÓN DE FORMULARIOS

Reducir la creación de personas al mínimo. Creación rápida: Nombre + Foto opcional. Guardar. Información adicional (fechas, lugar, biografía, notas) debe capturarse posteriormente.

## Flujo de Creación Simplificado

### Antes (Actual):
```
TreePage → AddFamilyMemberModal Completo → 
  - Nombre y apellido
  - Selección de padre/madre
  - Sexo del nuevo familiar
  - Relación con el árbol
  - Guardar
```

### Después (Nuevo):
```
TreePage → Botón "+" → Modal Minimal → 
  - Nombre (obligatorio)
  - Foto (opcional, upload o seleccionar)
  - Botón "Guardar familiar"
→ Persona creada → Menú contextual para añadir relaciones después
```

### Campos obligatorios mínimos:
1. **Nombre** - Texto obligatorio, siempre visible
2. **Foto** - Botón "Cambiar foto" opcional
   - Arrastra y suelta imagen
   - Seleccionar del álbum
   - Omitir (persona sin foto = ícono placeholder)

### Guardar acción:
- Crear persona con ID único
- Agregar al árbol centrado o en posición actual
- Toast de confirmación: "Familiar agregado exitosamente"
- Cerrar modal automáticamente

### Información adicional (post-creación)
Accesible después de guardar, no durante la creación:

1. **Fechas** - Fecha de nacimiento, fecha de fallecimiento (opcional)
2. **Lugar** - Ciudad, país de nacimiento
3. **Biografía** - Texto libre sobre la persona
4. **Notas** - Información adicional privada

### Flujo después de creación:
```
Persona creada → Menú contextual → [Editar] → 
  Panel lateral expandido o vista detalles
  Ingresar fechas, lugar, biografía, notas
  Guardar cambios
```

## Reducir Fricción

### Principios de diseño:
1. **Mínimo campos iniciales** - Solo nombre obligatorio
2. **Guardar automático** - Guardar mientras se escribe o botón destacado
3. **Pasos opcionales** - Información adicional es "más tarde"
4. **Errores perdonables** - Si falta foto, continuar sin ella

### Comparación:

| Campo | Flujo Actual | Flujo Nuevo |
|-------|-------------|-------------|
| Nombre | ✓ | ✓ |
| Apellido | ✓ | ✓ (opcional o del dueño) |
| Sexo | ✓ (selector) | ✓ (opcional, al añadir relaciones) |
| Padre/Madre | ✓ (selector complejo) | ✓ (después, por menú contextual) |
| Foto | ✓ (upload complejo) | ✓ (arrastrar o omitir) |
| Fechas | ✓ (todos los campos) | ✓ (después, en modo editar) |
| Biografía | ✓ (texto grande) | ✓ (después, opcional) |

---

## DISEÑO DEL MODAL MINIMAL

```
+----------------------------------+
|   Agregar Familiar               |
|  [X]                             |
+----------------------------------+
|  📷 Foto: [         Cambiar       ]|  ← Opcional
|                                  |
|  Nombre:        [ _______________ ]|  ← Obligatorio
|                                  |
|              [ Guardar ]         |
+----------------------------------+
```

### Estados del botón Guardar:
- **Primario**: Listo para guardar (nombre tiene contenido)
- **Deshabilitado**: Sin nombre (feedback visual inmediato)
- **Éxito**: Toast de confirmación, modal cierra

---

**IMPACTO**: Reducción drástica de fricción al crear nuevas personas. El usuario puede crear un árbol familiar en minutos en lugar de llenar un formulario largo. La información adicional se captura de forma incremental.

**RIESGOS**: 
- Usuarios poderán querer añadir toda la información de una vez
- Necesidad de educación: "puedes añadir más detalles después"
- Posible pérdida de información si usuario no recuerda guardar detalles después