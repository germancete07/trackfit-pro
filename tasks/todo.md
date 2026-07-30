# Todo: Landing page pública (beta gratuita)

Plan completo: `tasks/plan.md`. Spec: `specs/landing-page.md`.

## Fase 1 — Verificación previa
- [ ] Task 1: Revisar `app/layout.tsx` (metadata existente, resuelve Open Question #4 del spec)

## Fase 2 — Hero + metadata
- [ ] Task 2: Navbar + Hero (badge/botón/subcopy beta) + `export const metadata` en `app/page.tsx`

## Fase 3 — Cómo funciona
- [ ] Task 3: Sección "Cómo funciona" — layout asimétrico `sm:grid-cols-5` (4 pasos entrenador
      con conector / 3 pasos alumno en panel compacto), copy final del spec

## Fase 4 — Pricing + CTA final
- [ ] Task 4: Pricing desde `PLANS` de `lib/plans.ts` + badge de beta + CTA de card no
      clickeable ("Disponible próximamente") + CTA final sin mención de precio

**Checkpoint fases 2–4:** `tsc`/`build` limpios. Lectura completa de `app/page.tsx` sin restos
de copy viejo.

## Fase 5 — QA end-to-end
- [ ] Task 5: Verificación manual (Browser tool) — 6 puntos:
      1. Sin sesión → landing completa sin redirect
      2. Con sesión → redirect a `/dashboard` sin flash
      3. Click en ambos CTAs → `/register` → crea cuenta trainer real
      4. Responsive 375px / 1280px
      5. Grep de `$`/`ARS`/`cobra`/`pago` — solo dentro de pricing
      6. `<head>` con title/description/OG presentes

**Checkpoint final:** Success Criteria del spec cumplidos con evidencia real. Decidir con el
usuario qué hacer con la cuenta trainer de prueba creada durante el QA.
