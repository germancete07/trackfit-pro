# Implementation Plan: Retheme oscuro de toda la landing

Spec de referencia: `specs/landing-full-dark-retheme.md` (aprobado).

## Overview

Retheming visual completo de `app/page.tsx` a fondo oscuro consistente (`#0D0C14`/`#100E18`
alternados), un solo acento violeta en dos intensidades, sin cambios de copy. Se ejecuta
sección por sección, con checkpoint (tsc/build + verificación visual/contraste) después de
cada una, en el orden ya confirmado: Fundaciones → Hero → Mockup → Por qué TrackFit Pro →
Features → Cómo funciona → Pricing → CTA final + Footer → QA final. Todo dentro de
`app/page.tsx` + `app/globals.css`, sin JS nuevo, sigue siendo Server Component.

## Architecture Decisions

- Paleta y superficies: valores explícitos en `style={{}}` (mismo patrón que toda la landing
  viene usando), no la clase `.dark` del dashboard — mecanismos separados a propósito, ya
  documentado en `CLAUDE.md`.
- `.hero-cta-btn` se generaliza a `.btn-glow-hover` (mismo comportamiento, nombre reusable) para
  aplicar en navbar y potencialmente CTA final.
- **`--accent` se mueve del `<section>` del Hero al `<div>` raíz de la página** (corrección
  hecha antes de arrancar, no descubierta a mitad de camino): en la versión anterior estaba
  scoped al Hero porque era el único elemento que lo usaba; ahora que `.btn-glow-hover` se
  aplica también en Navbar y potencialmente CTA final —ninguno de los dos descendiente del
  Hero— la variable tiene que vivir en un ancestro común a todos. **No se sube a `:root` en
  `app/globals.css`**: sería un token específico de la landing filtrándose al namespace CSS
  global que comparte con el dashboard, mismo criterio ya aplicado para no mezclar con `.dark`.
  El `<div>` raíz de `app/page.tsx` (que ya envuelve Navbar + todas las secciones) es el
  ancestro común correcto y sigue siendo local a la landing.
- Acento `--accent` pasa de `#FF7A45` (coral) a `#8B7FFF` (violeta brillante) — coral queda
  completamente retirado.
- Card "Pro" de Pricing: `#8B7FFF` solo en borde/glow, nunca como fondo bajo texto (falla
  contraste para texto chico, ya calculado en el spec).
- Mockup de producto pasa de gradiente propio a la misma superficie de card que el resto.

## Task List

### Fase 1: Fundaciones de paleta (navbar + `--accent` + clases compartidas)

- [ ] **Task 1: Navbar a oscuro (colores base, sin glow todavía)**
  - **Descripción:** `background: rgba(13,12,20,0.85)`, `border-bottom:
    rgba(255,255,255,0.08)`, wordmark `#F5F3EE`, "Iniciar sesión"
    `rgba(245,243,238,0.65)`→hover `#F5F3EE`. Botón "Empezar gratis" sin cambio de color
    todavía (sigue violeta sólido `#534AB7`) — gana `.btn-glow-hover` en Task 4, una vez que
    la clase y `--accent` ya existan.
  - **Acceptance criteria:**
    - [ ] Navbar oscura, texto legible, sin restos de color pensado para fondo claro.
  - **Verification:** `npx tsc --noEmit`; inspección visual.
  - **Dependencies:** None.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

- [ ] **Task 2: Generalizar `.hero-cta-btn` → `.btn-glow-hover` + nueva `.feature-card`**
  - **Descripción:** Rename de la clase en `app/globals.css` (mismo `transition`/`:hover`),
    actualizar la referencia en el botón del Hero. Agregar `.feature-card` (hover:
    `translateY(-4px)`, `background: rgba(255,255,255,0.08)`, `border-color:
    rgba(139,127,255,0.3)`, `transition: 200ms ease`) — sin usarla todavía (se aplica en la
    fase de Features).
  - **Acceptance criteria:**
    - [ ] `.btn-glow-hover` existe y el Hero la usa (sin `.hero-cta-btn` residual).
    - [ ] `.feature-card` definida y correcta, aunque no se use hasta su fase.
  - **Verification:** `npx tsc --noEmit`; grep confirmando que no queda `hero-cta-btn` en el
    código; hover del botón del Hero sigue funcionando (regresión) — en este punto el Hero
    todavía tiene su propio `--accent` local (Task 3 lo mueve), así que el hover debería seguir
    andando sin cambios visibles todavía.
  - **Dependencies:** None.
  - **Files:** `app/page.tsx`, `app/globals.css`.
  - **Estimated scope:** S.

- [ ] **Task 3: Mover `--accent` al `<div>` raíz + `colorScheme` a `dark`**
  - **Descripción:** Quitar `["--accent" as any]: "#FF7A45"` del `style` del `<section>` del
    Hero. Agregar al `style` del `<div>` raíz de la página: `["--accent" as any]: "#8B7FFF"`
    (ya con el valor nuevo — el rename de valor coral→violeta se hace acá, no en la Fase 2,
    porque es donde vive la variable ahora) y `colorScheme: "dark"` (hoy dice `"light"`, ya no
    corresponde con toda la página oscura — afecta scrollbar/controles nativos del navegador).
    `backgroundColor` del `<div>` raíz pasa de `#F5F3EE` a `#0D0C14` como base/fallback (cada
    sección sigue pintando su propio fondo opaco encima, esto es solo para que no haya un
    flash claro en el primer frame antes de que las secciones pinten).
  - **Acceptance criteria:**
    - [ ] `--accent: #8B7FFF` definida en el `<div>` raíz, no en el Hero.
    - [ ] `colorScheme: "dark"` en el `<div>` raíz.
    - [ ] El Hero (EKG, blob secundario, botón) sigue leyendo `var(--accent)` correctamente
      por herencia — sin declarar la variable de nuevo ahí.
  - **Verification:** `npx tsc --noEmit`; `getComputedStyle` del Hero confirmando que
    `--accent` resuelve a `#8B7FFF` por herencia (no por declaración local); inspección visual
    confirmando que el Hero pasó de coral a violeta.
  - **Dependencies:** Task 2 (el Hero ya debe usar `.btn-glow-hover`, no `.hero-cta-btn`, antes
    de este cambio, para no mezclar dos ediciones del mismo botón).
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

- [ ] **Task 4: Aplicar `.btn-glow-hover` al botón "Empezar gratis" de la Navbar**
  - **Descripción:** Ahora que la clase (Task 2) y `--accent` en un ancestro común a la Navbar
    (Task 3) existen, se agrega `.btn-glow-hover` al botón de la Navbar.
  - **Acceptance criteria:**
    - [ ] Hover real (lift + glow violeta + brightness) en "Empezar gratis", igual que en el
      Hero.
  - **Verification:** `npx tsc --noEmit`; prueba de hover en navegador o verificación de la
    regla `:hover` en el CSSOM real si el pane no compone.
  - **Dependencies:** Task 3.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

### Checkpoint: Fase 1
- [ ] `tsc`/`build` limpios. Navbar oscura con hover real funcionando. Hero ya en violeta
  (efecto colateral esperado de Task 3, no un adelanto de la Fase 2 — el `background` del
  `<section>` del Hero todavía es `#14121B`, eso se homologa recién en la Fase 2). Aviso antes
  de seguir a Fase 2.

### Fase 2: Hero (homologación de tono)

- [ ] **Task 5: `#14121B` → `#0D0C14`**
  - **Descripción:** Actualizar el `background` del `<section>` del Hero. `--accent` ya vive
    en el `<div>` raíz desde la Fase 1 — acá solo cambia el color de fondo propio del Hero para
    homologarlo al resto de la página.
  - **Acceptance criteria:**
    - [ ] Hero en `#0D0C14`, idéntico al resto de las secciones que usan ese tono.
  - **Verification:** `npx tsc --noEmit`; inspección visual (captura si el pane compone, si no
    Chrome headless con `--virtual-time-budget`, mismo método ya usado).
  - **Dependencies:** Checkpoint Fase 1.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

### Checkpoint: Fase 2
- [ ] `tsc`/`build` limpios. Hero homologado al tono del resto de la página, acento único
  violeta confirmado visualmente en todo (Hero, Navbar). Aviso antes de seguir a Fase 3.

### Fase 3: Mockup de producto

- [ ] **Task 6: Mockup a superficie de card compartida**
  - **Descripción:** Sección pasa a `background: #100E18`. La card del mockup deja el
    gradiente propio (`linear-gradient(135deg, #1A1A1A, #2C2C2A, #1E1E2E)`) y pasa a
    `rgba(255,255,255,0.05)` + `border: 1px solid rgba(255,255,255,0.08)`. Barra de navegador:
    `border-bottom` a `rgba(255,255,255,0.08)`. Las 4 mini-cards internas no cambian (ya
    funcionan sobre oscuro).
  - **Acceptance criteria:**
    - [ ] Mockup usa la misma superficie que el resto de las cards de la página (no un
      tratamiento aislado).
    - [ ] Las 4 mini-cards internas siguen legibles, sin cambios de color propios.
  - **Verification:** `npx tsc --noEmit`; inspección visual.
  - **Dependencies:** Task 5 (sección inmediatamente después del Hero, se verifica que no haya
    salto de tono).
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 3
- [ ] `tsc`/`build` limpios. Mockup integrado visualmente, sin costura de tono contra el Hero.
  Aviso antes de seguir a Fase 4.

### Fase 4: Por qué TrackFit Pro

- [ ] **Task 7: Sección a oscuro**
  - **Descripción:** `background: #0D0C14`. Cards: `rgba(255,255,255,0.05)` +
    `rgba(255,255,255,0.08)`, sin `backdropFilter` (se retira, ya no cumple función sobre
    fondo sólido). Título `#F5F3EE`, descripción `rgba(245,243,238,0.6)`. Chip de ícono
    circular sin cambios. Copy intacto (4 bloques, sin parafrasear).
  - **Acceptance criteria:**
    - [ ] 4 cards oscuras, legibles, mismo copy exacto.
  - **Verification:** `npx tsc --noEmit`; inspección visual; comparación textual del copy
    contra el spec (mismo criterio ya aplicado en `specs/landing-why-trackfit.md`).
  - **Dependencies:** Task 6.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 4
- [ ] `tsc`/`build` limpios. Copy verificado sin variación. Aviso antes de seguir a Fase 5.

### Fase 5: Features

- [ ] **Task 8: Sección a oscuro + hover real en cards**
  - **Descripción:** `background: #100E18`. Cards a la misma superficie que "Por qué
    TrackFit Pro", clase `.feature-card` aplicada (ya definida en Task 2). Chip de ícono:
    `rgba(83,74,183,0.10)` → `rgba(83,74,183,0.20)`. Título/desc a colores oscuros. Copy
    intacto (6 features).
  - **Acceptance criteria:**
    - [ ] 6 cards oscuras con hover real (se levantan + cambian de tono al pasar el mouse).
    - [ ] Copy exacto, sin cambios.
  - **Verification:** `npx tsc --noEmit`; prueba de hover en navegador (o verificación de la
    regla `:hover` en el CSSOM real si el pane no compone).
  - **Dependencies:** Task 7.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 5
- [ ] `tsc`/`build` limpios. Hover de Features verificado con evidencia real (no asumido).
  Aviso antes de seguir a Fase 6.

### Fase 6: Cómo funciona

- [ ] **Task 9: Sección a oscuro, asimetría 4/3 intacta**
  - **Descripción:** `background: #0D0C14`. Línea conectora `rgba(83,74,183,0.25)` →
    `rgba(139,127,255,0.35)`. Panel del bloque alumno `rgba(83,74,183,0.04)` →
    `rgba(83,74,183,0.10)`. Divisor `sm:border-l` a `rgba(255,255,255,0.08)`. Textos a colores
    oscuros. **No se toca el layout** (`sm:grid-cols-5`, 3/5–2/5, 4 pasos entrenador + 3
    alumno) ni el copy de los 7 pasos.
  - **Acceptance criteria:**
    - [ ] Sección oscura, asimetría 4/3 pixel-idéntica a como está hoy (solo cambian colores).
    - [ ] Copy de los 7 pasos exacto, sin variación.
  - **Verification:** `npx tsc --noEmit`; inspección visual; comparación textual del copy.
  - **Dependencies:** Task 8.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 6
- [ ] `tsc`/`build` limpios. Asimetría 4/3 y copy verificados sin cambios. Aviso antes de
  seguir a Fase 7.

### Fase 7: Pricing

- [ ] **Task 10: Sección a oscuro, card "Pro" con borde/glow (no fondo)**
  - **Descripción:** `background: #100E18`. Cards no-populares a
    `rgba(255,255,255,0.05)`/`rgba(255,255,255,0.08)`, texto oscuro. Card "Pro": fondo se
    mantiene en el gradiente ya probado (`#534AB7`→`#4239A3`, sin cambios), se agrega `border:
    1px solid rgba(139,127,255,0.6)` + `box-shadow: 0 0 40px rgba(83,74,183,0.45)`. Badge
    "Más popular" sin cambios. CTA "Disponible próximamente" — verificar contraste tal cual
    está.
  - **Acceptance criteria:**
    - [ ] 3 cards oscuras, "Pro" con borde brillante + glow visible, sin `#8B7FFF` como fondo
      bajo texto en ningún lado.
    - [ ] Precios/copy exactos (vienen de `PLANS`, sin tocar `lib/plans.ts`).
  - **Verification:** `npx tsc --noEmit`; inspección visual; contraste del texto de la card
    "Pro" contra su fondo (sigue siendo el gradiente ya probado, no debería requerir
    recálculo, pero se confirma que no cambió por error).
  - **Dependencies:** Task 9.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 7
- [ ] `tsc`/`build` limpios. Card "Pro" verificada sin problema de contraste. Aviso antes de
  seguir a Fase 8.

### Fase 8: CTA final + Footer

- [ ] **Task 11: CTA final a oscuro, evaluar `.btn-glow-hover`**
  - **Descripción:** `background` de la sección a `#0D0C14`. Card violeta sin cambios de
    fondo. Botón "Crear mi cuenta": probar `.btn-glow-hover` visualmente; si el glow violeta
    no se nota bien sobre el botón blanco, se deja sin ella (decisión visual en esta tarea,
    confirmado que no hace falta preguntar).
  - **Acceptance criteria:**
    - [ ] Sección oscura, card violeta intacta, decisión sobre `.btn-glow-hover` tomada y
      documentada en el resultado de la tarea.
  - **Verification:** `npx tsc --noEmit`; inspección visual de ambas variantes (con/sin glow)
    antes de decidir.
  - **Dependencies:** Task 10.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

- [ ] **Task 12: Footer a oscuro**
  - **Descripción:** `background` de sección a `#100E18`. `border-top` a
    `rgba(255,255,255,0.08)`. Wordmark `#F5F3EE`. Texto "¿Ya tenés cuenta?"
    `rgba(245,243,238,0.5)`. Link "Iniciá sesión" — confirmar contraste del violeta `#534AB7`
    sobre `#100E18`.
  - **Acceptance criteria:**
    - [ ] Footer oscuro, legible, sin restos de color de fondo claro.
  - **Verification:** `npx tsc --noEmit`; inspección visual; contraste del link violeta.
  - **Dependencies:** Task 11.
  - **Files:** `app/page.tsx`.
  - **Estimated scope:** XS.

### Checkpoint: Fase 8
- [ ] `tsc`/`build` limpios. CTA final y footer verificados. Aviso antes de la fase final de
  QA.

### Fase 9: QA final

- [ ] **Task 13: Verificación manual completa end-to-end**
  - **Descripción:** Scroll completo de arriba a abajo confirmando que no hay ningún punto
    claro; responsive en 375/768/1024/1280px por sección; contraste de cualquier combinación
    no cubierta explícitamente en el spec; `tsc`/`build` finales; confirmar que el guard de
    sesión (`redirect("/dashboard")`) sigue intacto (no se tocó, pero se verifica dado que se
    editó el archivo muchas veces en esta tarea); confirmar que `--accent` resuelve
    correctamente en los tres puntos que la usan (Hero, Navbar, y CTA final si terminó
    usándola).
  - **Acceptance criteria:** Todos los Success Criteria del spec cumplidos con evidencia real.
  - **Verification:** Reporte de resultado de cada punto.
  - **Dependencies:** Checkpoint Fase 8.
  - **Files:** ninguno (solo verificación).
  - **Estimated scope:** S.

### Checkpoint final
- [ ] Todos los Success Criteria del spec cumplidos con evidencia real.
- [ ] Ningún punto del scroll vuelve a fondo claro.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| `--accent` quedaba scoped al Hero y no llegaba a Navbar/CTA final | Alto si no se corregía antes de implementar | Resuelto explícitamente en Task 3 de la Fase 1, antes de tocar cualquier botón fuera del Hero |
| Retirar `backdropFilter` de las cards cambia el aspecto más de lo esperado (dependía de él para algo no previsto) | Bajo | Verificación visual explícita en cada fase de cards (Fases 3, 4, 5) |
| Browser pane vuelve a fallar composición durante alguna fase | Medio (ya pasó varias veces) | Mismo fallback ya establecido: Chrome headless + `--virtual-time-budget`, o verificación estructural por CSSOM/computed styles |
| Asimetría 4/3 de "Cómo funciona" se rompe accidentalmente al tocar solo colores | Bajo | Task 9 exige explícitamente confirmar que el layout no cambió, solo colores |
| Card "Pro" de Pricing pierde el glow por error de especificidad (mismo tipo de bug que el de `animation-delay` ya visto) | Bajo–Medio | Verificar visualmente el glow real, no solo que el CSS esté declarado |

## Open Questions

Ninguna — spec aprobado sin pendientes.
