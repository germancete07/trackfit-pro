# Todo: Rediseño del Hero — fondo oscuro, tipografía condensada, movimiento continuo

Plan completo: `tasks/plan.md`. Spec: `specs/landing-hero-redesign-dark.md`.

## Fase 1 — Fundaciones
- [ ] Task 1: Cargar Bebas Neue + Oswald vía `next/font/google` (subsets latin + latin-ext)
- [ ] Task 2: Fondo del Hero a `#14121B` + retirar el degradado del `<div>` raíz (causa
      eliminada, no viñeta) — `colorScheme: "light"` del wrapper se mantiene sin cambios

**Checkpoint 1:** `tsc`/`build` limpios. Hero oscuro, sin costura de color en 375/768/1024/1280px.

## Fase 2 — Contenido del Hero
- [ ] Task 3: Bebas Neue en `<h1>` + Oswald en subcopy, `--accent: #FF7A45`, copy sin cambios
      (título opción A confirmado)
- [ ] Task 4: Botón CTA con micro-interacción de hover real (lift + glow + brightness)

**Checkpoint 2:** `tsc`/`build` limpios. Hero legible, hover verificado.

## Fase 3 — Movimiento continuo
- [ ] Task 5: `@keyframes` EKG + blob flotante en `app/globals.css`, bajo
      `prefers-reduced-motion: no-preference`
- [ ] Task 6: Línea EKG (SVG) + 2 blobs flotantes en el Hero, `aria-hidden`, sin JS

**Checkpoint 3:** `tsc`/`build` limpios. Movimiento continuo confirmado sin JS.
`prefers-reduced-motion: reduce` detiene los loops.

## Fase 4 — QA end-to-end
- [ ] Task 7: Verificación manual completa — responsive, contraste, sin costura post-degradado,
      reveal de entrada + movimiento continuo conviven, hover del botón

**Checkpoint final:** Success Criteria del spec cumplidos con evidencia real.
