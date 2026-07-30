# Implementation Plan: Presencia visual + movimiento en el Hero

Spec de referencia: `specs/landing-hero-motion.md` (aprobado).

## Overview

Cambios en 2 archivos: `app/globals.css` (nuevo keyframe `heroReveal` + clase
`.animate-hero-reveal`, bajo `prefers-reduced-motion: no-preference`) y `app/page.tsx`
(degradado en el `<div>` raíz, sección Hero pasa a `relative overflow-hidden` con 2 blobs
decorativos + wrapper `relative z-10` para el contenido, clases `animate-hero-reveal delay-*`
en cascada sobre los 5 elementos existentes). Sin JS nuevo, sin dependencias nuevas, sin tocar
ninguna otra sección.

## Decisiones heredadas del spec (no reabrir)

- CSS puro (`@keyframes` + `animation-delay`), reusando el patrón ya existente de
  `.animate-page-in`/`.animate-card-in` — sin client component, sin `IntersectionObserver`.
- Blobs: grande arriba-derecha (`#534AB7`, 18%, blur 90px) + mediano izquierda (`#8884DE`,
  16%, blur 80px), `aria-hidden` + `pointer-events-none`, tamaño reducido en mobile.
- Degradado vertical `#F1EFFA → #F3F1F4 → #F5F3EE → #F5F3EE` (0/30/65/100%) sobre el `<div>`
  raíz, `background-size: 100% 1400px`, sin `background-attachment: fixed`.
- Sin cambios en navbar, features, cómo funciona, pricing, CTA final, footer.

## Task List

### Task 1: `app/globals.css` — keyframe + clase de reveal

- **Descripción:** Agregar el bloque `@media (prefers-reduced-motion: no-preference) { @keyframes heroReveal {...} .animate-hero-reveal {...} }` junto a `.animate-page-in`/`.animate-card-in` (mismo estilo de comentario de sección).
- **Acceptance:** Clase disponible, sin animación si `prefers-reduced-motion: reduce`.
- **Verify:** Lectura visual del CSS agregado, sin errores de sintaxis (build más adelante lo confirma).
- **Dependencies:** None.
- **Files:** `app/globals.css`.
- **Scope:** XS.

### Task 2: `app/page.tsx` — degradado en el `<div>` raíz

- **Descripción:** Reemplazar `style={{ background: "#F5F3EE", colorScheme: "light" }}` del wrapper raíz por `backgroundColor`/`backgroundImage`/`backgroundSize`/`backgroundRepeat` según el spec.
- **Acceptance:** Degradado visible desde el tope, se aplana a `#F5F3EE` antes del final de su franja.
- **Verify:** `npx tsc --noEmit`.
- **Dependencies:** None (independiente de Task 1 y 3, pero mismo archivo que Task 3 → secuencial en la práctica).
- **Files:** `app/page.tsx`.
- **Scope:** XS.

### Task 3: `app/page.tsx` — blobs + wrapper + clases de animación en el Hero

- **Descripción:** `<section>` del Hero pasa a `relative overflow-hidden` (sin `gap` propio). Se insertan los 2 `<div>` de blobs (absolute, aria-hidden, pointer-events-none). El contenido existente (badge/h1/p/div-cta/p) se envuelve en `<div className="relative z-10 flex flex-col items-center gap-6">` y cada elemento gana `animate-hero-reveal` + el `delay-*` correspondiente (0/100/200/300/500).
- **Acceptance:** Los 5 elementos existentes conservan su contenido/clases actuales, solo ganan las clases nuevas y el wrapper. Blobs visibles detrás, sin romper legibilidad.
- **Verify:** `npx tsc --noEmit`.
- **Dependencies:** Task 2 (mismo archivo, se hace después para evitar conflictos de edición).
- **Files:** `app/page.tsx`.
- **Scope:** S.

### Checkpoint: Tasks 1–3
- [ ] `npx tsc --noEmit` y `npm run build` limpios.

### Task 4: Verificación manual (Browser tool)

- **Descripción:** Ejecutar la lista de "Testing / Verificación" del spec:
  1. Cascada fade+slide-up visible al cargar (badge → h1 → subcopy → CTA → helper).
  2. DevTools con `prefers-reduced-motion: reduce` emulado → recargar → Hero visible de inmediato, sin animación.
  3. 375px/768px/1024px/1280px — blobs proporcionados, sin scroll horizontal, texto legible.
  4. Scroll lento desde el tope hasta pasar el mockup — sin salto de color perceptible en ningún punto (contra navbar al principio, contra el resto de la página al final). Ajustar `background-size` si hace falta.
  5. Vidrio esmerilado de la navbar se ve igual que antes sobre el tramo más tintado del degradado.
- **Acceptance:** Los 5 puntos verificados con evidencia (screenshot si el Browser pane está disponible; si no, DOM/JS + descripción concreta de lo observado).
- **Verify:** Reporte de resultado de cada punto.
- **Dependencies:** Checkpoint Tasks 1–3.
- **Files:** ninguno (solo verificación).
- **Scope:** S.

### Checkpoint final
- [ ] Todos los Success Criteria del spec cumplidos con evidencia real.

## Paralelización

Tasks 2 y 3 caen en el mismo archivo — secuenciales. Task 1 (CSS) es independiente y podría
ir en paralelo, pero dado el tamaño total de la tarea no amerita paralelizar procesos
separados; se ejecuta todo en orden 1 → 2 → 3 → 4.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| `background-size: 100% 1400px` no calza bien en algún breakpoint (se corta muy pronto/tarde) | Bajo (el mecanismo de aplanado tolera el error) | Verificación visual real en Task 4, punto 3, ajuste de valor si hace falta |
| Blobs compiten con legibilidad del texto en algún viewport intermedio | Bajo | `z-10` en el wrapper de contenido + opacidades bajas ya definidas en el spec; se confirma visualmente |
| Browser pane no disponible para capturas (pasó en la tarea anterior) | Bajo | Verificación por DOM/JS (computed styles, getBoundingClientRect) como fallback, igual que en el QA de la landing completa |

## Open Questions

Ninguna — spec aprobado sin cambios pendientes.
