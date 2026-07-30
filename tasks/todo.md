# Todo: Presencia visual + movimiento en el Hero

Plan completo: `tasks/plan.md`. Spec: `specs/landing-hero-motion.md`.

- [ ] Task 1: `app/globals.css` — keyframe `heroReveal` + `.animate-hero-reveal` (bajo `prefers-reduced-motion: no-preference`)
- [ ] Task 2: `app/page.tsx` — degradado en el `<div>` raíz
- [ ] Task 3: `app/page.tsx` — blobs + wrapper `relative z-10` + clases `animate-hero-reveal delay-*` en los 5 elementos del Hero

**Checkpoint:** `tsc`/`build` limpios.

- [ ] Task 4: Verificación manual — cascada de animación, `prefers-reduced-motion`, responsive 375/768/1024/1280, scroll sin costura de color, vidrio de navbar sin romperse

**Checkpoint final:** Success Criteria del spec cumplidos con evidencia real.
