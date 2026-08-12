# Implementation Plan: Rediseño del flujo de armado de rutinas (lado entrenador)

Spec de referencia: `specs/template-form-redesign.md` (aprobado).

## Overview

Rediseño visual + de jerarquía de interacción de 5 archivos del flujo de armado de rutinas del
entrenador (armador, selector de biblioteca, vista de rutina asignada, lista de plantillas),
más dos cambios fundacionales compartidos por toda la app (Fase 0). Cero cambios de lógica de
negocio en todo el plan, con una única excepción marcada explícitamente: la Fase 0.2 sí cambia
comportamiento real (el default de tema del dashboard), y se trata con el mismo nivel de
cautela que `middleware.ts` en este proyecto. Se ejecuta fase por fase, con checkpoint
(tsc/build + verificación visual/contraste + verificación funcional + verificación en
375×812 Android/Chrome emulado) después de cada una, en el orden ya confirmado en el spec:
Fase 0 (fundaciones) → Armador → Selector de biblioteca → Vista de alumno → Lista de
plantillas → QA final.

## Architecture Decisions

- Mecanismo: CSS custom properties + clase `.dark` **ya existente** del dashboard (togglable,
  persistida en `localStorage` + `profiles.theme_preference`) — mecanismo opuesto, a propósito,
  al de la landing (que es siempre oscura, sin `.dark`). Documentado en el spec, no se
  redecide acá.
- `Button.tsx` (Fase 0.1) es una adición pura de `dark:` en sus 4 variantes — sin cambiar el
  comportamiento actual en modo claro. Se arregla antes que cualquiera de los 5 archivos porque
  todos dependen de él para su jerarquía visual en dark mode.
- Default de tema del dashboard (Fase 0.2): el fallback para "sin preferencia guardada" pasa a
  ser el **literal `'dark'`**, no `matchMedia`/`'system'` reimplementado. Dos archivos cambian
  en conjunto (`app/layout.tsx` + `app/dashboard/layout.tsx`) para evitar un flash oscuro→claro
  post-hidratación; `ThemeProvider.tsx` no se toca. Riesgo marcado: `app/layout.tsx` es
  compartido por landing/login/register además del dashboard — se verifica explícitamente que
  esas rutas no cambian.
- No se tocan valores de `:root`/`.dark` en `app/globals.css` — solo se agregan variables
  nuevas y propias de este alcance donde el spec lo pide (glow del acento).
- `lib/exerciseCategories.ts` se mantiene intacto salvo ajuste puntual de contraste si algún
  chip específico falla — no se rediseña la paleta completa de categorías.

## Task List

### Fase 0: Fundaciones (Button.tsx + default de tema del dashboard)

- [ ] **Task 1: `Button.tsx` — soporte dark mode en las 4 variantes**
  - **Descripción:** Agregar `dark:` a `primary`/`secondary`/`ghost`/`danger` en
    `components/ui/Button.tsx`. Pura adición — no se toca ninguna clase existente de modo
    claro, no se cambia la firma del componente ni sus props.
  - **Acceptance criteria:**
    - [ ] Las 4 variantes tienen tratamiento dark visualmente distinguible entre sí (mismo
      criterio de jerarquía que hoy en claro: primary > secondary > ghost, danger diferenciado
      por color).
    - [ ] Modo claro pixel-idéntico a como está hoy (sin regresión).
  - **Verification:** `npx tsc --noEmit`; `npm run build`; inspección visual de las 4 variantes
    en ambos modos (se puede usar cualquier pantalla que ya use `Button` para probar, ej.
    Login).
  - **Dependencies:** None.
  - **Files:** `components/ui/Button.tsx`.
  - **Estimated scope:** S.

- [ ] **Task 2: Dashboard oscuro por default sin preferencia guardada — ⚠️ único cambio de
  comportamiento real de todo este plan, cautela nivel `middleware.ts`**
  - **Descripción:** En `app/layout.tsx`, reemplazar `var theme = stored || 'system';` por una
    rama de 3 casos explícitos: `'light'`→claro, `'dark'`→oscuro, `'system'`→resuelve vía
    `matchMedia` (sin cambios), `null` (nunca guardó nada)→oscuro directo, literal, sin pasar
    por `matchMedia`. En `app/dashboard/layout.tsx` línea 61, cambiar
    `profile.theme_preference ?? "system"` a `profile.theme_preference ?? "dark"` — mismo
    principio, del lado del servidor. Ambos cambios van en el mismo commit/checkpoint, nunca
    por separado (si se aplica solo uno de los dos, se reintroduce el flash oscuro→claro
    post-hidratación que el script anti-flash existe para evitar — ver spec Fase 0.2).
  - **Acceptance criteria:**
    - [ ] Usuario sin `localStorage['tf-theme']` y sin `profiles.theme_preference`: dashboard
      carga oscuro, sin flash a claro, sin importar el modo del SO.
    - [ ] Usuario con `'light'`, `'dark'` o `'system'` guardado explícitamente: comportamiento
      idéntico al actual, sin cambios.
    - [ ] Landing (`/`), `/login`, `/register`: sin cambios visuales — siguen siempre claras,
      el guard `isDashboard` del script sigue funcionando igual.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; prueba manual con
    `localStorage.clear()` real (no solo lectura de código) confirmando oscuro directo sin
    parpadeo; prueba con `tf-theme` en cada uno de los 3 valores explícitos confirmando que no
    cambian; visita a `/`, `/login`, `/register` confirmando que siguen claras.
  - **Dependencies:** None (independiente de Task 1, pero se agrupan en la misma fase por ser
    ambas fundacionales).
  - **Files:** `app/layout.tsx`, `app/dashboard/layout.tsx`.
  - **Estimated scope:** S.

- [x] **Task 2b (encontrada durante la verificación del checkpoint, no prevista en el spec
  original): fix de `handleLogout()` en `Navbar.tsx`**
  - **Descripción:** Verificando el flujo real de logout (dashboard oscuro → logout → `/login`)
    se encontró que `router.push("/login")` + `router.refresh()` (navegación cliente, no
    recarga completa) dejaba la clase `dark` pegada en `/login`, porque el script anti-flash de
    `app/layout.tsx` solo corre en la carga inicial del documento. Con el nuevo default
    (dashboard oscuro para todos), esto pasó de ser un edge case raro a un bug de caso común:
    `LoginForm.tsx` usa `Input`/`Button` con `dark:text-white` sobre la card de login que
    mantiene fondo blanco fijo — campos de email/contraseña invisibles (blanco sobre blanco) en
    cualquier logout desde un dashboard oscuro. Fix: `window.location.href = "/login"`, mismo
    patrón ya usado en `LoginForm.tsx` línea 32 para un problema análogo (cookie de sesión).
    Se eliminó también `useRouter()`/`router`, que quedó sin uso en el archivo.
  - **Acceptance criteria:**
    - [ ] Tras logout desde un dashboard oscuro, `/login` carga sin la clase `dark`.
    - [ ] Campos de email/contraseña con texto oscuro legible sobre fondo claro, no blanco
      sobre blanco.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; flujo real end-to-end (login → 
    dashboard oscuro → click real en "Cerrar sesión" → verificar `hasDark` y
    `getComputedStyle` de los inputs de `/login`).
  - **Dependencies:** Task 2.
  - **Files:** `components/shared/Navbar.tsx`.
  - **Estimated scope:** XS.

### Checkpoint: Fase 0
- [ ] `tsc`/`build` limpios. `Button.tsx` con dark mode completo en las 4 variantes, sin
  regresión en claro. Dashboard confirmado oscuro por default para usuarios sin preferencia
  (probado con `localStorage` limpio de verdad), preferencias explícitas existentes intactas,
  landing/login/register sin cambios. Flujo real de logout verificado end-to-end, sin la clase
  `dark` pegada en `/login`, campos legibles. Verificado en 375×812 Android/Chrome emulado.
  Aviso antes de seguir a la Fase 1 (Armador).

### Fase 1: Armador (`TemplateForm.tsx`)

- [x] **Task 3: Jerarquía — botón principal vs. "Agregar ejercicio" — COMPLETADO**
  - **Descripción:** Botón submit (`<Button type="submit" size="lg">`) gana `.btn-glow-hover`
    (clase ya existente, definida en `globals.css` para la landing, se reusa tal cual — se
    verificó que dependía de `--accent` scoped a la landing; se definió una equivalente local
    al `<form>` del armador en vez de ensanchar el radio de la variable de la landing).
    "Agregar ejercicio desde biblioteca" pasa de `h-12`/ancho completo a **`h-11`** (no `h-10`
    como decía este plan originalmente) `/w-fit` con padding horizontal, centrado, manteniendo
    el tratamiento dashed/ghost. **Decisión tomada en implementación:** `h-10` (40px) por sí
    solo ya incumple el mínimo de 44×44px de área táctil — se saltó directo a `h-11` (44px
    exactos) en vez de agregar padding invisible para inflar el hit-area sin cambiar el tamaño
    visible, que habría sido más complejo para el mismo resultado. Documentado en
    `specs/template-form-redesign.md` sección 1 y 1.1.
  - **Acceptance criteria:**
    - [ ] Botón submit inconfundible frente a "Agregar ejercicio": distinto en tamaño, ancho y
      micro-interacción (glow), no solo en color.
    - [ ] "Agregar ejercicio" sigue funcionando igual (abre el picker), solo cambia apariencia.
    - [ ] Área táctil de "Agregar ejercicio" ≥44×44px verificada en mobile.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; prueba funcional de que ambos
    botones siguen disparando sus acciones actuales sin cambios; verificación visual en
    375×812 Android/Chrome emulado confirmando que la jerarquía se distingue de un vistazo.
  - **Dependencies:** Checkpoint Fase 0 (necesita `Button.tsx` con dark mode ya resuelto).
  - **Files:** `components/trainer/TemplateForm.tsx`.
  - **Estimated scope:** S.

- [ ] **Task 4: Dark mode del resto del armador**
  - **Descripción:** Fondo del formulario/cards internas a `--card-bg`/`--card-border`. Agregar
    `dark:` a todos los `text-gray-XXX` sin variant (mismo patrón `dark:text-white/90`/
    `dark:text-white/60` ya usado en `Input.tsx`). Banner de error (fix de scroll ya
    commiteado, **no se toca esa lógica**, solo sus clases): agregar
    `dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400` (mismo patrón que el bloque
    ámbar de `ActiveAssignmentCard.tsx` línea 259). Auditar toggle Reps/Tiempo, letras de
    bloque A-E, mover arriba/abajo, eliminar ejercicio, tabs de día, "Agregar día" para que
    ninguno compita en tamaño/peso con el submit — documentar cualquier caso encontrado.
  - **Acceptance criteria:**
    - [ ] Sin ningún `text-gray-XXX`/color fijo sin `dark:` remanente en el archivo.
    - [ ] Banner de error legible en dark, con el mismo comportamiento de scroll de hoy
      (verificado, no asumido) — reproducir el mismo escenario de validación que disparó el fix
      original y confirmar que el scroll a la vista sigue funcionando igual en ambos modos.
    - [ ] Ningún control de tercer nivel compite visualmente con el submit.
  - **Acceptance criteria adicional (movimiento):**
    - [ ] Loading del submit (`loading={loading}`) se ve bien en dark (spinner con
      `currentColor`).
    - [ ] Transición de expandir/colapsar card de ejercicio suave si hoy es un corte abrupto
      (confirmado en implementación, no asumido de antemano).
    - [ ] Cero blobs, gradientes ambientales, líneas EKG o movimiento continuo (límite explícito
      del spec).
  - **Verification:** `npx tsc --noEmit`; `npm run build`; contraste WCAG calculado (no a ojo)
    para cada combinación nueva; verificación funcional completa (crear/editar rutina de
    prueba end-to-end: validación, chips reps/tiempo, bloques A-E, drag-and-drop, export PDF —
    todo debe funcionar exactamente igual que antes); verificación en 375×812 Android/Chrome
    emulado.
  - **Dependencies:** Task 3.
  - **Files:** `components/trainer/TemplateForm.tsx`.
  - **Estimated scope:** M.

### Checkpoint: Fase 1 — COMPLETADO
- [x] `tsc`/`build` limpios. Jerarquía submit vs. "Agregar ejercicio" inconfundible en ambos
  modos (medido: 44×283px vs. 48×343px full-width). Dark mode completo en el armador,
  incluyendo 2 bugs reales encontrados en el camino (contraste de colores de bloque A-E,
  chips inválidos invisibles por especificidad CSS — ambos documentados en spec sección 1.1 y
  corregidos). Banner de error y toda la lógica (validación, chips, bloques A-E, drag, export)
  verificados funcionando igual que antes mediante un flujo real end-to-end (crear rutina →
  agregar ejercicio de biblioteca → asignar bloque → guardar → confirmar en la lista). Contraste
  calculado en cada combinación nueva. Verificado en 375×812 Android/Chrome emulado. Cuenta y
  rutina de prueba borradas de producción.

### Fase 2: Selector de biblioteca (`ExerciseLibraryPicker.tsx` vía `Modal.tsx`)

- [x] **Task 5: Fix de `Modal.tsx` — título hardcodeado — COMPLETADO**
  - **Descripción:** Título (`#111827` fijo) → `var(--text-primary)`. Subtítulo (`#6b7280`
    fijo) → `var(--text-secondary)`. **Encontrado en implementación, más allá de lo previsto:**
    el botón de cerrar (`background: rgba(0,0,0,0.06)`, `color: #6b7280`) y los bordes de
    header/footer (`rgba(0,0,0,0.07)`) tenían el mismo problema — corregidos con
    `var(--surface-input)`/`var(--text-secondary)`/`var(--surface-elevated-border)`, ya
    existentes en `globals.css`.
  - **Acceptance criteria:**
    - [ ] Título y subtítulo del modal legibles en ambos modos.
    - [ ] Sin cambio de comportamiento del modal (abrir/cerrar, portal, overlay).
  - **Verification:** `npx tsc --noEmit`; `npm run build`; inspección visual del modal abierto
    en ambos modos.
  - **Dependencies:** Checkpoint Fase 1.
  - **Files:** `components/ui/Modal.tsx`.
  - **Estimated scope:** XS.

- [x] **Task 6: Dark mode del picker — categorías y resultados — COMPLETADO**
  - **Descripción:** Colores de categoría en `lib/exerciseCategories.ts` se mantuvieron sin
    cambios (confirmado autocontenidos y opacos — contraste calculado 5.87:1 en el peor caso,
    no depende del tema). Lista de resultados ya usaba variables — sin cambios ahí. **Encontrado
    en implementación:** 6 hardcodes más de `#9ca3af` (botón volver, ícono de búsqueda, 3 textos
    de estado, footer) — coincide exacto con el valor light de `var(--text-secondary)` ya
    existente, reemplazado 1:1. El link "+ Crear en biblioteca" (`#534AB7`) repetía el mismo
    bug de contraste de la Fase 1 (2.37:1 en dark, calculado) — mismo fix vía
    `useTheme().resolvedTheme`.
  - **Acceptance criteria:**
    - [ ] Categorías legibles en dark (contraste verificado, ajuste puntual si hace falta).
    - [ ] Lista de resultados y su hover completamente dark-aware.
    - [ ] Selección de ejercicio (`onClick={() => onSelect(ex)}`) sigue funcionando igual.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; contraste WCAG calculado para
    cualquier chip de categoría ajustado; prueba funcional de selección de ejercicio desde el
    picker; verificación en 375×812 Android/Chrome emulado.
  - **Dependencies:** Task 5.
  - **Files:** `components/trainer/ExerciseLibraryPicker.tsx`, `lib/exerciseCategories.ts` (solo
    si hace falta ajuste puntual de contraste).
  - **Estimated scope:** S.

### Checkpoint: Fase 2 — COMPLETADO
- [x] `tsc`/`build` limpios. Modal con título/subtítulo/botón cerrar/bordes legibles en ambos
  modos (verificado con `getComputedStyle` real). Picker completamente dark-aware, selección de
  ejercicio verificada funcionando igual (flujo real completo: categoría → subcategoría →
  ejercicio agregado a la rutina). Área táctil de filas de resultado 58.5px. Verificado en
  375×812 Android/Chrome emulado. Cuenta de prueba borrada de producción.

### Fase 3: Vista de rutina asignada (`ActiveAssignmentCard.tsx`)

- [x] **Task 7: Dark mode completo + revisión de "Editar rutina" vs. "Cambiar" — COMPLETADO**
  - **Descripción:** Card destacada (línea 169, `border-brand-200 bg-brand-50/30`) gana
    `dark:border-brand-500/30 dark:bg-brand-500/10` (mismo patrón de intensidades que el bloque
    ámbar ya correcto, línea 259). Completar `dark:` en nombre de rutina, fechas, "Estructura de
    la rutina", nombres de ejercicio en chips, y botones de footer (Regenerar/Limpiar
    duplicados/Cancelar, hoy `text-amber-600`/`text-blue-500`/`text-red-400` sin `dark:`) —
    replicando el criterio ya usado en el bloque de edición de días (líneas 240-266). Por Open
    Question ya resuelta en el spec: "Editar rutina" y "Cambiar" **no** se diferencian entre sí,
    ambas quedan `variant="secondary"` como hoy — solo se verifica que ambas sean claramente
    secundarias frente al resto de la pantalla en ambos modos.
  - **Acceptance criteria:**
    - [ ] Sin ningún `text-gray-XXX`/color fijo sin `dark:` remanente en el archivo.
    - [ ] Card destacada mantiene su efecto de "esto está destacado" en dark (no se ve como
      tinta casi blanca perdida).
    - [ ] Todas las acciones (Editar, Cambiar, Exportar, Regenerar, Limpiar duplicados,
      Cancelar) siguen funcionando exactamente igual que hoy.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; contraste WCAG calculado para cada
    combinación nueva; prueba funcional de cada acción del footer y de la card; verificación en
    375×812 Android/Chrome emulado.
  - **Dependencies:** Checkpoint Fase 2.
  - **Files:** `components/trainer/ActiveAssignmentCard.tsx`.
  - **Estimated scope:** M.

### Checkpoint: Fase 3 — COMPLETADO
- [x] `tsc`/`build` limpios. Card destacada y todo el texto/botones dark-aware, verificado con
  `getComputedStyle` real sobre datos de producción (trainer + alumno + rutina + asignación de
  prueba, creados y luego borrados): verde-400 ("Rutina activa"), brand-300 (chips de días,
  "Editar días", "Ver rutina completa"), ámbar-400/azul-400/rojo-400 (footer). Todas las
  acciones verificadas funcionando igual que antes, incluyendo el flujo completo de "Editar
  días" → togglear → guardar → confirmado persistido tras recargar. Una falsa alarma descartada
  (doble-clic sincrónico del propio script de prueba, no bug real). Un bug real de especificidad
  CSS encontrado en revisión (mismo patrón que los chips de la Fase 1, tratado igual): el fondo
  `#2A2A40` del panel "Editar días" perdía contra `.dark .bg-white` y solo se veía bien por
  coincidencia — corregido con `data-elevated` + regla dirigida, verificado `rgb(42,42,64)`
  exacto con datos reales. Cuenta, alumno y rutina de prueba borrados de producción (dos
  rondas).

### Fase 4: Lista de plantillas (`TemplateLibrary.tsx` + `templates/page.tsx`)

- [x] **Task 8: Dark mode completo de la lista — COMPLETADO**
  - **Descripción:** `TemplateLibrary.tsx` no tenía ningún `dark:` — completado en contador de
    ejercicios (`dark:text-brand-300`)/alumnos (`dark:text-green-400`), separador (`·`,
    `dark:text-white/20`), botones de ícono. "Editar" (`primary`) vs. "Asignar" (`secondary`)
    verificado distinguible tras el fix de `Button.tsx` de la Fase 0, con datos reales.
    `templates/page.tsx`: **no necesitó cambios** — el `<h1>` (`text-gray-900`) ya está cubierto
    por la regla global, contrario a lo que este plan asumía sin haberlo verificado.
  - **2 hallazgos de criterio, no bugs nuevos, correcciones a supuestos usados en fases
    anteriores** (documentados en spec sección 4.1): (1) las reglas globales `.dark
    .text-gray-XXX` solo cubren 300-900, nunca 100/200 — encontrado y corregido un caso real
    (el separador "·"), auditadas las fases previas sin otras instancias; (2) las reglas
    globales nunca cubren variantes `hover:` (apuntan a la clase plana, Tailwind genera un
    selector distinto para `hover:clase`) — fix suplementario de baja severidad (solo estado
    hover, no legibilidad base) aplicado en `TemplateForm.tsx` (Fase 1, ya aprobada) y en los
    botones de ícono de este archivo.
  - **Acceptance criteria:**
    - [x] Sin ningún `text-gray-XXX`/color fijo sin `dark:` remanente en ambos archivos.
    - [x] "Editar" vs. "Asignar" siguen distinguiéndose claramente en dark.
    - [x] Duplicar/eliminar/editar/asignar siguen funcionando exactamente igual que hoy.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; `getComputedStyle` real sobre datos
    de producción (h1, contador, botones); prueba funcional real de duplicar/eliminar;
    verificación en 375×812 Android/Chrome emulado.
  - **Dependencies:** Checkpoint Fase 3.
  - **Files:** `components/trainer/TemplateLibrary.tsx`, `components/trainer/TemplateForm.tsx`
    (fix suplementario de hover), `app/dashboard/templates/page.tsx` (sin cambios).
  - **Estimated scope:** S.

### Checkpoint: Fase 4 — COMPLETADO
- [x] `tsc`/`build` limpios. Lista de plantillas completamente dark-aware, verificado con
  `getComputedStyle` real. Jerarquía Editar/Asignar intacta. Duplicar y eliminar probados
  funcionando igual que antes con datos reales. Verificado en 375×812 Android/Chrome emulado.
  Cuenta y rutinas de prueba borradas de producción.

### Fase 5: QA final

- [x] **Task 9: Verificación manual completa end-to-end — COMPLETADO**
  - **Descripción:** Flujo funcional completo verificado con datos reales de producción en
    375×812 Android/Chrome emulado, modo oscuro: crear rutina → agregar ejercicio vía picker →
    corregir mismatch → asignar bloque A (`#60a5fa` confirmado) → guardar → asignar a alumno →
    ver `ActiveAssignmentCard` → exportar PDF (modal con preview real) → editar (persistido,
    confirmado en lista) → eliminar (confirmado, `EmptyState`). Toggle de dark mode probado
    explícitamente: default oscuro reconfirmado con `localStorage` limpio real (cuenta nueva);
    toggle a "Claro" persiste tras reload completo; modo claro sin regresión (`#9CA3AF`
    original intacto en "Agregar ejercicio"). Landing/login reconfirmados sin `.dark` con SO en
    oscuro y `localStorage` limpio. Heading levels revisados (h1→h2→h3, sin saltos).
  - **Hallazgo fuera de alcance, documentado y NO corregido**: botones de ícono
    (duplicar/eliminar) de `TemplateLibrary.tsx`, área táctil real ~26×26px — preexistente, no
    introducido por este rediseño, ajustarlo no estaba aprobado en ninguna tarea de este plan.
  - **Acceptance criteria:** Todos los Success Criteria del spec cumplidos con evidencia real.
  - **Verification:** `tsc`/`build` limpios. Cuenta y alumno de prueba borrados de producción.
  - **Dependencies:** Checkpoint Fase 4.
  - **Files:** ninguno (solo verificación).
  - **Estimated scope:** M.

### Checkpoint final — COMPLETADO
- [x] Todos los Success Criteria del spec cumplidos con evidencia real.
- [x] Ninguna lógica de negocio cambiada en ningún archivo (excepto el default de tema,
  Fase 0.2, ya verificado explícitamente y reconfirmado en Task 9).
- [x] Verificado en mobile real (375×812 Android/Chrome emulado) en cada fase, no solo al
  final.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Fase 0.2 aplicada a medias (solo `app/layout.tsx` o solo `app/dashboard/layout.tsx`) reintroduce un flash oscuro→claro | Alto | Task 2 exige explícitamente que ambos archivos cambien en el mismo checkpoint, con prueba manual de `localStorage` limpio, no solo lectura de código |
| Arreglar `Button.tsx` (Fase 0.1) afecta visualmente pantallas fuera de alcance (Alumnos, Chat, Stats) | Bajo (ya resuelto como Open Question en el spec: se acepta, es pura mejora) | Ninguna acción adicional — documentado como aceptado |
| `.btn-glow-hover` depende de `--accent` scoped a la landing y no está disponible en el armador | Medio | Task 3 verifica esto explícitamente antes de aplicar la clase; si depende de la variable de la landing, se define una equivalente local al dashboard en vez de ensanchar el radio de esa variable |
| Reducir "Agregar ejercicio" cae por debajo del mínimo de área táctil en mobile | Medio | Materializado: `h-10` (el valor original de este plan) sí caía debajo del mínimo — corregido a `h-11` (44px) en la implementación, medido y confirmado en 375×812 |
| Cambios de clases en el banner de error (Task 4) afectan sin querer la lógica de scroll ya commiteada | Medio (mismo tipo de regresión ya vista antes en esta app) | Task 4 exige reproducir el mismo escenario de validación que disparó el fix original y confirmar que el comportamiento de scroll no cambió |
| Browser pane vuelve a fallar composición durante alguna fase | Medio (ya pasó varias veces en este proyecto) | Mismo fallback ya establecido: Chrome headless + `--virtual-time-budget`, o verificación estructural por CSSOM/computed styles |
| Verificación funcional se salta por apuro al ser "solo" cambios visuales | Alto si ocurre (el spec es explícito en que la lógica no debe tocarse) | Cada tarea de los 5 archivos incluye un paso de verificación funcional explícito, no solo visual |

## Open Questions

Ninguna — spec aprobado sin pendientes (Open Questions del spec ya resueltas con la opción
recomendada, ver `specs/template-form-redesign.md`).
