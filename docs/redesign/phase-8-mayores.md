# FASE 8: DISEÑO PARA ADULTOS MAYORES

Validar toda la interfaz considerando:
- Tipografías legibles
- Botones grandes
- Contraste alto
- Menos clics
- Menos decisiones
- Menos ruido visual

Eliminar complejidad innecesaria. La aplicación debe poder ser utilizada por una persona sin experiencia tecnológica.

## Principios de Accesibilidad

### Tipografías Legibles
- Usar Inter (sans-serif) para todo el contenido UI
- Tamaño mínimo: 16px (1rem) para cuerpo de texto
- Tamaños grandes para títulos: 24px, 32px, 48px
- Altura de línea cómoda: 1.5 o más
- Mantener Playfair Display para títulos elegantes, pero asegurando legibilidad

### Botones Grandes
- Altura mínima: 44px (mínimo táctil)
- Ancho mínimo: 44px en dispositivos touch
- Espaciado entre botones: mínimo 8px (space-2)
- Borde visible y claro (contrast)
- Estado hover y focus-visible evidente

### Contraste Alto
- Relación de contraste mínima 4.5:1 para texto normal (WCAG AA)
- Relación 3:1 para texto grande (18px+ en negrita)
- Colores no usar solo para conveying meaning
- Paleta actual (Verde Bosque + Dorado Cálido) debe revisarse para contraste

### Menos Clics y Decisiones

#### Flujo simplificado:
1. Abrir app → Ver árbol + Botón + ← 1 paso
2. Querer agregar familiar → Presionar + → Modal → Escribir nombre → Guardar ← 3 pasos máximos
3. Querer editar → Click nodo → Menú → Editar → Listo ← 3 pasos máximos

#### Evitar:
- Menús anidados más de 2 niveles
- Confirmaciones múltiples ("¿Estás seguro? Sí/No")
- Preguntas redundantes
- Configuraciones que requieren decisión inmediata

### Menos Ruido Visual

#### Eliminar completamente:
- Toggles y switches visibles innecesarios
- Badges informativos pequeños que añaden ruido
- Bordes decorativos sin propósito
- Sombras excesivas
- Múltiples colores llamativos en pantalla simultánea

#### Mantener (con propósitos claros):
- Contraste en texto legible
- Sombras para elevación (significa "clicable")
- Bordes en nodos seleccionados (indica estado actual)
- Colores semánticos (verde = vivo, gris = fallecido - pero con texto acompañante)

## Flujo para Usuario Sin Experiencia Tecnológica

### Primera vez que abren la app:

```
Paso 1: Ver título ARBOL-GEN-PRO
Paso 2: Ver árbol familiar centrado (grande, fotos si hay)
Paso 3: Botón "[+] Agregar familiar" prominentemente visible
Paso 4: Hacer clic → Campo nombre aparecer
Paso 5: Escribir nombre → Presionar "Guardar"
Paso 6: Confirmación: "Familiar agregado"
Paso 7: Regreso al árbol, nodo aparece centrado

Si el usuario tiene dudas:
  → Tooltips automáticos en primeros 5 minutos
  → Texto explicativo en pantalla corta
  → Sin menús complejos a menos que se los pida
```

### Navegación básica:
- **Click en nodo** → Ver opciones (editar, detalles)
- **Botón +** → Agregar nuevo familiar
- **Búsqueda** → Escribir nombre para encontrar
- **Mouse scroll** → Acercar/alejar (zoom)
- **Arrastar fondo** → Mover alrededor del árbol

### Errores y retroalimentación:
- Mensajes claros: "Error: escriba un nombre" (no códigos técnicos)
- Confirmaciones: "✓ Familiar guardado" (no "operation completed")
- Deshacer visible: "Deshacer" después de acción importante

---

## MUESTRA DE VERIFICACIÓN

### Checklist de accesibilidad:

#### Visual
- [ ] Texto legible sin aumentar tamaño del navegador
- [ ] Contraste de color mínimo 4.5:1
- [ ] Botones táctiles mín. 44x44px
- [ ] Sin color solo para meaning (texto acompañante siempre)

#### Interacción
- [ ] Click/Enter activan mismos botones
- [ ] Focus-visible claro en todos los elementos interactivos
- [ ] Hover provides feedback visual
- [ ] Keyboard navigation funcional

#### Flujo
- [ ] Máximo 3 clics para acciones comunes
- [ ] Sin menús anidados > 2 niveles
- [ ] Errores explicados en lenguaje claro
- [ ] Camino obvio "siguiente paso"

#### Contenido
- [ ] Instrucciones sin jerga técnica
- [ ] Textos de botón descriptivos ("Guardar" no "Submit")
- [ ] Tooltips explicativos donde sea necesario
- [ ] Instrucciones iniciales opcionales

---

**OBJETIVO**: La aplicación debe ser usable por:
- Una persona de 70+ años sin experiencia tecnológica
- Alguien que nunca ha usado una app de árbol genealógico
- Alguien que cómodamente use solo click y scroll de mouse

**RIESGOS SI NO SE VALIDA**:
- Usuario se siente intimidado por interfaz compleja
- Abandono de la app por no entender cómo usarla
- Frustración por demasiadas opciones o decisiones
- Dificultad para encontrar funcionalidades básicas