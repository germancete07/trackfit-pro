# Todo: Rediseño del flujo de armado de rutinas (lado entrenador)

Plan completo: `tasks/plan.md`. Spec: `specs/template-form-redesign.md`.

## Fase 0 — Fundaciones (`Button.tsx` + default de tema del dashboard)
- [x] Task 1: `Button.tsx` — soporte dark mode en las 4 variantes (primary/secondary/ghost/danger)
- [x] Task 2: ⚠️ Dashboard oscuro por default sin preferencia guardada (`app/layout.tsx` +
  `app/dashboard/layout.tsx`, fallback `'dark'` literal — único cambio de comportamiento real
  del plan, cautela nivel `middleware.ts`). Causa raíz resuelta en
  `supabase/migration_v38.sql` (aplicada y verificada: dark 16, light 1, sin `system`
  restante); este código queda como defensa adicional.
- [x] Task 2b (encontrada en verificación, no en el spec original): fix de `handleLogout()` en
  `components/shared/Navbar.tsx` — `router.push`/`router.refresh()` → `window.location.href =
  "/login"`, mismo patrón que `LoginForm.tsx`. Sin el fix, la clase `dark` quedaba pegada tras
  logout y los campos de email/contraseña de `/login` renderizaban blanco sobre blanco (bug de
  caso común, no edge case, como consecuencia directa del nuevo default). Ver spec sección 0.4.

**Checkpoint 0:** `tsc`/`build` limpios. Dark mode completo en `Button.tsx` sin regresión en
claro. Dashboard oscuro por default verificado con `localStorage` limpio real; preferencias
explícitas intactas; landing/login/register sin cambios. Flujo real de logout verificado
end-to-end (dashboard oscuro → logout → `/login` claro, campos legibles, sin blanco sobre
blanco). Verificado en 375×812 Android/Chrome emulado. Aviso antes de Fase 1.

## Fase 1 — Armador (`TemplateForm.tsx`)
- [x] Task 3: Jerarquía — submit con `.btn-glow-hover` (`--accent` local al form, no se tocó
  el de la landing), "Agregar ejercicio" reducido (`h-11`/`w-fit`, 44px de área táctil
  verificado — se ajustó de `h-10` a `h-11` porque `h-10` quedaba debajo del mínimo)
- [x] Task 4: Dark mode del resto del armador + 2 bugs reales encontrados y corregidos: (1)
  contraste insuficiente en 3 de 5 colores de bloque A-E (calculado, ver spec 1.1) — nuevo
  `GROUP_COLORS_DARK` vía `useTheme().resolvedTheme`; (2) chips de reps/tiempo inválidos
  invisibles en dark mode por especificidad CSS (`.dark input {...} !important` clobbeaba el
  estado inválido) — fix con `data-invalid` + regla más específica en `globals.css`

**Checkpoint 1:** Jerarquía submit vs. "Agregar ejercicio" inconfundible en ambos modos (44px
"Agregar ejercicio" vs. 48px full-width submit, medido). Dark mode completo, incluyendo los 2
bugs reales encontrados y corregidos. Banner de error y toda la lógica (validación, chips,
bloques, drag) verificados funcionando igual que antes — end-to-end real: rutina de prueba
creada con ejercicio de biblioteca, bloque A asignado, guardada y confirmada en la lista.
Contraste calculado para cada combinación nueva. Verificado en 375×812 Android/Chrome emulado
(picker, chips, submit, bloques). `tsc`/`build` limpios. Cuenta y rutina de prueba borradas de
producción. Aviso antes de Fase 2.

## Fase 2 — Selector de biblioteca (`ExerciseLibraryPicker.tsx` vía `Modal.tsx`)
- [x] Task 5: Fix de `Modal.tsx` — título/subtítulo hardcodeados a tokens de tema. Se encontraron
  2 hardcodes más de los previstos (botón cerrar, bordes header/footer) — corregidos igual.
- [x] Task 6: Dark mode del picker completo — botón volver, ícono de búsqueda, textos de estado,
  link "+ Crear en biblioteca" (mismo bug de contraste que el banner de borrador de Fase 1,
  mismo fix vía `useTheme`). Categorías de `exerciseCategories.ts` confirmadas sin cambios
  (autocontenidas, contraste calculado 5.87:1 en el peor caso).

**Checkpoint 2:** Modal legible en ambos modos (verificado vía `getComputedStyle` real: título
`rgba(255,255,255,0.9)`, botón volver `rgba(255,255,255,0.07)`/`rgba(255,255,255,0.5)`). Picker
completamente dark-aware, selección de ejercicio verificada funcionando igual (flujo real:
categoría → subcategoría → ejercicio → aparece en la rutina). Área táctil de filas de resultado
58.5px, sobre el mínimo. Verificado en 375×812 Android/Chrome emulado. `tsc`/`build` limpios.
Cuenta de prueba borrada de producción. Aviso antes de Fase 3.

## Fase 3 — Vista de rutina asignada (`ActiveAssignmentCard.tsx`)
- [x] Task 7: Dark mode completo (card destacada, chips de días, "Editar días", desglose de
  rutina, footer) — "Editar rutina" vs. "Cambiar" sin diferenciar entre sí (ya resuelto en
  spec). Todos los colores verificados con datos reales: `getComputedStyle` sobre "Rutina
  activa" (verde-400), chips de días (brand-300/brand-500-20%), "Editar días"/"Ver rutina
  completa" (brand-300), Regenerar (ámbar-400), Limpiar duplicados (azul-400), Cancelar
  (rojo-400) — todos coinciden con lo esperado.

**Checkpoint 3:** Card destacada y todo el texto/botones dark-aware, confirmado con
`getComputedStyle` real (no solo inspección visual). Flujo funcional end-to-end verificado con
datos reales de producción (trainer + alumno + rutina + asignación temporales, borrados al
terminar): asignar rutina, ver `ActiveAssignmentCard`, abrir "Editar días", togglear un día y
guardar — confirmado persistido tras recargar. Una falsa alarma descartada en el camino (un
doble-clic sincrónico de mi propio script de prueba, no un bug real — confirmado repitiendo con
una pausa entre acciones). Un bug real de especificidad CSS encontrado y corregido en revisión
(mismo patrón que el de los chips de Fase 1, no tratado distinto): el fondo `#2A2A40` del panel
"Editar días" perdía en silencio contra `.dark .bg-white` y solo se veía bien por coincidencia
de tono — corregido con `data-elevated` + regla dirigida en `globals.css`, verificado
`rgb(42,42,64)` exacto. `tsc`/`build` limpios. Cuenta, alumno y rutina de prueba borrados de
producción (dos rondas: verificación funcional + verificación del fix de especificidad). Aviso
antes de Fase 4.

## Fase 4 — Lista de plantillas (`TemplateLibrary.tsx` + `templates/page.tsx`)
- [x] Task 8: Dark mode completo de la lista, jerarquía Editar/Asignar verificada tras fix de
  `Button.tsx`. 2 hallazgos de criterio (no bugs nuevos, correcciones a supuestos de fases
  anteriores): (1) `text-gray-200`/`100` nunca estuvieron cubiertos por las reglas globales
  (solo 300-900) — corregido acá y auditado en las fases previas (sin otras instancias); (2)
  las variantes `hover:` NUNCA estuvieron cubiertas por esas reglas (apuntan a la clase plana,
  no a `.hover\:clase:hover`) — fix suplementario de baja severidad en `TemplateForm.tsx`
  (Fase 1, ya aprobada) y en los botones de ícono de este archivo. `templates/page.tsx` no
  necesitó cambios (el `<h1>` ya estaba cubierto).

**Checkpoint 4:** Lista completamente dark-aware, verificado con `getComputedStyle` sobre datos
reales (h1 = `#F2F2F0`, contador = brand-300, "Editar"/"Asignar" con jerarquía intacta).
Duplicar y eliminar probados funcionando igual que antes. Verificado en 375×812 Android/Chrome
emulado. `tsc`/`build` limpios. Cuenta y rutinas de prueba borradas de producción. Aviso antes
de la fase de QA.

## Fase 5 — QA final
- [x] Task 9: Verificación manual end-to-end completa en 375×812 Android/Chrome emulado, modo
  oscuro, con datos reales: crear rutina → agregar ejercicio (picker) → corregir mismatch →
  asignar bloque A → guardar → asignar a alumno → ver `ActiveAssignmentCard` → exportar PDF →
  editar → eliminar. Default oscuro reconfirmado con `localStorage` limpio real (cuenta nueva).
  Toggle a "Claro" probado, persiste tras reload. Landing/login confirmados sin `.dark` con SO
  en oscuro. Modo claro sin regresión (color original intacto). Headings sin saltos de nivel.
  Un hallazgo fuera de alcance anotado, no corregido (botones de ícono de `TemplateLibrary.tsx`
  con área táctil ~26px, preexistente, no introducido por esta tarea).

**Checkpoint final:** Success Criteria del spec cumplidos con evidencia real. Ninguna lógica de
negocio cambiada (excepto el default de tema, ya verificado explícitamente en Fase 0 y
reconfirmado acá). Verificado en mobile real en cada fase, no solo al final. `tsc`/`build`
limpios. Cuenta y alumno de prueba borrados de producción.
