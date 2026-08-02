# Implementation Plan: Rediseño del Hero — fondo oscuro, tipografía condensada, movimiento continuo

Spec de referencia: `specs/landing-hero-redesign-dark.md` (aprobado).

## Overview

Reemplazar el Hero actual (claro, degradado sutil) por la nueva dirección visual (fondo
`#14121B`, Bebas Neue + Oswald vía `next/font/google`, línea EKG + blobs animados en loop CSS
puro, botón con micro-interacción, acento `#FF7A45` como variable CSS) — mismo título/subcopy
de siempre, sin cambios de copy. Incluye retirar el degradado del `<div>` raíz (ya no cumple
propósito, confirmado con medición real). Todo dentro de `app/page.tsx` + `app/globals.css`,
sin JS nuevo, sin tocar navbar/middleware/resto de secciones.

## Architecture Decisions

- `next/font/google` (Bebas_Neue + Oswald, subsets `latin`+`latin-ext`) — primera Google Font
  para UI del proyecto, self-hosted en build time. Justificado y verificado con captura real de
  glifos en español (ver spec).
- Movimiento continuo (línea EKG + blobs) en CSS puro (`@keyframes` + `animation: ... infinite`
  bajo `prefers-reduced-motion: no-preference`) — mismo patrón que el reveal de
  `specs/landing-hero-motion.md`, sin client component.
- Acento como variable CSS (`--accent: #FF7A45`) en el contenedor del Hero — swap de color en
  una línea si hace falta más adelante.
- Degradado del `<div>` raíz (de la tarea anterior) se elimina — confirmado con medición real
  que ya no cumple ningún propósito visual con el Hero nuevo opaco.
- Navbar y el resto de las secciones no se tocan.

## Task List

### Fase 1: Fundaciones (fuente + fondo)

- [ ] **Task 1: Cargar Bebas Neue + Oswald vía `next/font/google`**
  - **Descripción:** Agregar los imports/instancias de fuente al tope de `app/page.tsx`
    (`subsets: ["latin", "latin-ext"]`), sin aplicarlas todavía a ningún elemento — solo la
    fundación para las tareas siguientes.
  - **Acceptance criteria:**
    - [ ] `next/font/google` resuelve ambas familias sin error de build.
  - **Verification:**
    - [ ] `npx tsc --noEmit` limpio.
    - [ ] `npm run build` limpio.
  - **Dependencies:** None.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

- [ ] **Task 2: Fondo del Hero a `#14121B` + retirar el degradado del `<div>` raíz**
  - **Descripción:** `<section>` del Hero pasa a `background: "#14121B"`. El `<div>` raíz
    vuelve a `backgroundColor: "#F5F3EE"` flat, sin `backgroundImage`/`backgroundSize`/
    `backgroundRepeat` (retiro completo del degradado de `specs/landing-hero-motion.md`, ya
    sin propósito). **`colorScheme: "light"` se mantiene sin cambios** en el `<div>` raíz — es
    independiente del degradado que se retira (controla el color de UI nativa del navegador —
    scrollbar, autofill, etc. — no el fondo de la página) y sigue siendo correcto: el resto de
    la página (fuera del Hero) sigue siendo clara, así que el esquema de color nativo del
    navegador debe seguir siendo `light` para toda la página, Hero incluido — el Hero es una
    sección oscura dentro de una página que sigue declarándose `light` en conjunto, no pasa a
    `dark`.
  - **Acceptance criteria:**
    - [ ] Hero con fondo sólido oscuro.
    - [ ] Wrapper raíz sin `backgroundImage`.
    - [ ] Wrapper raíz conserva `colorScheme: "light"` exactamente como está hoy — no se
      toca, no se quita, no pasa a `"dark"` ni a un valor mixto.
    - [ ] Sin ningún resto de tinte perceptible entre el fin del Hero y el resto de la página
      (verificar en los 4 breakpoints, con el mismo método de muestreo por canvas usado en la
      revisión del spec si hace falta confirmar un valor límite).
  - **Verification:**
    - [ ] `npx tsc --noEmit` limpio.
    - [ ] Inspección visual/color en 375/768/1024/1280px.
  - **Dependencies:** None (independiente de Task 1, pero mismo archivo → se hace en orden).
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 1
- [ ] `tsc`/`build` limpios. Hero oscuro visible, sin costura de color contra el resto de la
  página en ningún breakpoint.

### Fase 2: Contenido del Hero (tipografía + acento + botón)

- [ ] **Task 3: Aplicar Bebas Neue al `<h1>` + Oswald al subcopy, acento coral**
  - **Descripción:** `<h1>` gana la clase de Bebas Neue (`bebas.className`) y color
    `#F5F3EE`, manteniendo el texto exacto ("Tu plataforma de entrenamiento personal", opción A
    confirmada — sin cambios de copy). Subcopy gana Oswald vía `fontFamily: "var(--font-oswald)"`
    (o clase equivalente). Contenedor del Hero gana `style={{ ["--accent"]: "#FF7A45" }}`. Badge
    y texto helper ajustan color para contraste sobre fondo oscuro (`rgba(245,243,238,...)` en
    vez de los grises pensados para fondo claro).
  - **Acceptance criteria:**
    - [ ] Título y subcopy con la tipografía nueva, texto sin ninguna variación respecto al
      copy aprobado.
    - [ ] Contraste de texto sobre `#14121B` correcto (ya calculado en el spec: 17.6:1).
  - **Verification:**
    - [ ] `npx tsc --noEmit` limpio.
    - [ ] Captura visual confirmando glifos correctos (mismo criterio que la prueba del spec).
  - **Dependencies:** Task 1, Task 2.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

- [ ] **Task 4: Botón CTA con micro-interacción de hover**
  - **Descripción:** El CTA principal pasa a usar `var(--accent)` como fondo (texto oscuro
    `#14121B`), con `transition` + estado `:hover` (`translateY(-3px) scale(1.03)`,
    `box-shadow` con el acento, `filter: brightness(1.08)`) — mismo comportamiento verificado
    en el prototipo del spec. Vía clase CSS nueva en `app/globals.css` (no inline, porque
    `:hover` no se puede expresar en `style={{}}`).
  - **Acceptance criteria:**
    - [ ] Botón con fondo coral, texto oscuro legible.
    - [ ] Hover real: se levanta, brilla, con glow del acento — no solo cambia de color.
  - **Verification:**
    - [ ] `npx tsc --noEmit` limpio.
    - [ ] Prueba manual de hover en navegador (captura antes/durante hover si el Browser pane
      está disponible; si no, `getComputedStyle` en `:hover` simulado o verificación de que las
      reglas CSS correctas están presentes en el stylesheet).
  - **Dependencies:** Task 3 (necesita el contenedor con `--accent` ya definido).
  - **Files:** `app/page.tsx`, `app/globals.css`.
  - **Estimated scope:** S.

### Checkpoint: Fase 2
- [ ] `tsc`/`build` limpios. Hero legible, botón con hover real verificado.

### Fase 3: Movimiento continuo (EKG + blobs)

- [ ] **Task 5: `@keyframes` de EKG y blob flotante en `app/globals.css`**
  - **Descripción:** Agregar `ekgDraw` (stroke-dashoffset, 3.5s linear infinite) y `floatBlob`
    (translate + scale sutil, 8s/10s ease-in-out infinite) bajo `@media
    (prefers-reduced-motion: no-preference)`, junto a los `@keyframes` ya existentes de
    `specs/landing-hero-motion.md`.
  - **Acceptance criteria:**
    - [ ] Ambos keyframes definidos, gateados bajo el media query correcto (mismo patrón que
      `heroReveal`).
  - **Verification:**
    - [ ] Lectura del CSS agregado — sin errores de sintaxis (el build de Task 6 lo confirma).
  - **Dependencies:** None (independiente, pero se hace después de Fase 2 para no interferir).
  - **Files:** `app/globals.css`.
  - **Estimated scope:** XS.

- [ ] **Task 6: Insertar la línea EKG (SVG) + 2 blobs flotantes en el Hero**
  - **Descripción:** `<svg>` con `<polyline>` en forma de latido entre el badge y el `<h1>`,
    color `var(--accent)`, animación `ekgDraw`. Dos `<div>` de blob (violeta de marca `#534AB7`
    y `var(--accent)`), `aria-hidden="true"`, `pointer-events-none`, opacidad 0.25–0.35 (más
    alta que la versión clara, confirmado que se ve bien sobre fondo oscuro), animación
    `floatBlob`.
  - **Acceptance criteria:**
    - [ ] Línea EKG visible, en loop, sin JS.
    - [ ] 2 blobs visibles, en loop, sin tapar el texto ni afectar legibilidad.
    - [ ] `aria-hidden="true"` en ambos elementos decorativos.
  - **Verification:**
    - [ ] `npx tsc --noEmit` y `npm run build` limpios.
    - [ ] `getComputedStyle` confirmando `animationIterationCount: "infinite"` y ausencia de
      JS/timers (mismo método usado en la verificación del spec).
    - [ ] `prefers-reduced-motion: reduce` emulado → loops detenidos, línea/blobs en estado
      final estático (no ocultos).
  - **Dependencies:** Task 5, Task 3 (necesita `--accent` ya definido).
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 3
- [ ] `tsc`/`build` limpios. Movimiento continuo confirmado sin JS. `prefers-reduced-motion`
  respetado.

### Fase 4: QA end-to-end

- [ ] **Task 7: Verificación manual completa (Browser tool)**
  - **Descripción:** Ejecutar la lista de "Testing / Verificación" del spec de punta a punta:
    responsive 375/768/1024/1280px, contraste real, ausencia de costura de color post-degradado
    retirado, reveal de entrada (`.animate-hero-reveal`, heredado de la tarea anterior) sigue
    funcionando junto con el movimiento continuo nuevo, hover del botón, `tsc`/`build`.
  - **Acceptance criteria:** Los 6+ puntos del spec verificados con evidencia real (captura si
    el pane está disponible; si no, el mismo tipo de verificación por DOM/JS/canvas ya usado en
    tareas anteriores de este proyecto — nunca "debería andar" sin comprobarlo).
  - **Verification:** Reporte de resultado de cada punto.
  - **Dependencies:** Checkpoint Fase 3.
  - **Files:** ninguno (solo verificación).
  - **Estimated scope:** S.

### Checkpoint final
- [ ] Todos los Success Criteria del spec cumplidos con evidencia real.
- [ ] Ningún archivo de prueba/lab quedó en el repo (ya no debería haber ninguno — la
  verificación de esta fase se hace directamente sobre `app/page.tsx`, no sobre un prototipo
  aparte).

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Bebas Neue en mobile genera wrapping feo del título (fuente ancha en mayúsculas) | Medio | Verificación visual explícita en Task 3 y en el checkpoint de QA, en 375px específicamente |
| Retirar el degradado del `<div>` raíz deja algún resto de estilo sin limpiar, o se toca `colorScheme` por error | Bajo | Task 2 especifica explícitamente, en su propia descripción y acceptance criteria (no solo acá), que `colorScheme: "light"` se mantiene sin cambios y qué queda del `style` del wrapper (`backgroundColor` solamente, sin `backgroundImage`) |
| Micro-interacción de hover no se puede verificar visualmente si el Browser pane vuelve a fallar (ya pasó varias veces en este proyecto) | Bajo–Medio | Task 4 y Task 7 documentan el fallback (CSS rules verification / canvas screenshot vía Chrome headless, como ya se hizo en la revisión del spec) |
| `prefers-reduced-motion` gatea `heroReveal` (de la tarea anterior) Y los `@keyframes` nuevos por separado — riesgo de que alguno quede sin el guard | Bajo | Task 5 exige explícitamente el mismo patrón de media query que `heroReveal` |

## Open Questions

Ninguna — spec aprobado sin pendientes (título confirmado: opción A, sin cambios).
