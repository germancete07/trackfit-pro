# Todo: Retheme oscuro de toda la landing

Plan completo: `tasks/plan.md`. Spec: `specs/landing-full-dark-retheme.md`.

## Fase 1 — Fundaciones de paleta (navbar + `--accent` + clases compartidas)
- [ ] Task 1: Navbar a oscuro (colores base, sin glow todavía)
- [ ] Task 2: `.hero-cta-btn` → `.btn-glow-hover` (generalizada) + nueva `.feature-card`
- [ ] Task 3: Mover `--accent` al `<div>` raíz (no a `:root` global) + `colorScheme` a `dark`
- [ ] Task 4: Aplicar `.btn-glow-hover` al botón "Empezar gratis" de la Navbar

**Checkpoint 1:** `tsc`/`build` limpios. Navbar con hover real. Aviso antes de Fase 2.

## Fase 2 — Hero
- [ ] Task 5: `#14121B` → `#0D0C14` (homologación de tono; `--accent` ya vive en el `<div>` raíz desde Fase 1)

**Checkpoint 2:** Hero homologado, acento único violeta confirmado en Hero + Navbar. Aviso antes de Fase 3.

## Fase 3 — Mockup de producto
- [ ] Task 6: Mockup a superficie de card compartida (deja el gradiente propio)

**Checkpoint 3:** Sin costura de tono contra el Hero. Aviso antes de Fase 4.

## Fase 4 — Por qué TrackFit Pro
- [ ] Task 7: Sección a oscuro, copy intacto

**Checkpoint 4:** Copy verificado sin variación. Aviso antes de Fase 5.

## Fase 5 — Features
- [ ] Task 8: Sección a oscuro + `.feature-card` con hover real

**Checkpoint 5:** Hover verificado con evidencia real. Aviso antes de Fase 6.

## Fase 6 — Cómo funciona
- [ ] Task 9: Sección a oscuro, asimetría 4/3 y copy intactos

**Checkpoint 6:** Asimetría y copy verificados sin cambios. Aviso antes de Fase 7.

## Fase 7 — Pricing
- [ ] Task 10: Sección a oscuro, card "Pro" con borde/glow (nunca `#8B7FFF` como fondo de texto)

**Checkpoint 7:** Card "Pro" sin problema de contraste. Aviso antes de Fase 8.

## Fase 8 — CTA final + Footer
- [ ] Task 11: CTA final a oscuro, `.btn-glow-hover` evaluado visualmente (no forzado)
- [ ] Task 12: Footer a oscuro

**Checkpoint 8:** CTA final y footer verificados. Aviso antes de la fase de QA.

## Fase 9 — QA final
- [ ] Task 13: Verificación manual end-to-end (scroll completo, responsive, contraste, guard de sesión, `--accent` en los 3 puntos de uso)

**Checkpoint final:** Success Criteria del spec cumplidos con evidencia real. Ningún punto del
scroll vuelve a fondo claro.
