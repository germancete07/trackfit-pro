# Implementation Plan: Landing page pública (beta gratuita)

Spec de referencia: `specs/landing-page.md` (aprobado).

## Overview

Reescritura in-place de `app/page.tsx` (ya existe una landing funcional, pero framed como
cobro activo). Un solo archivo principal, sin migración, sin cambios de Server Actions ni RLS
— es contenido estático + un `export const metadata`. El guard de sesión existente
(`getUser()` + `redirect("/dashboard")`) no se toca. Se divide en tareas por sección para que
cada una sea revisable y verificable de forma incremental, aunque todas caigan en el mismo
archivo (por eso el orden es estrictamente secuencial, no paralelizable entre sí).

## Decisiones heredadas del spec (no reabrir)

- Reescritura in-place de `app/page.tsx`, no archivo nuevo.
- Único CTA accionable de toda la página: "Unirme a la beta gratuita" / "Crear mi cuenta" →
  `/register` (ya verificado como autoregistro real de trainer, sin invitación).
- CTA de cada card de pricing: texto no-clickeable "Disponible próximamente" (`<div>`/`<span>`,
  no `<button>`/`<a>`).
- Precios desde `PLANS` de `lib/plans.ts`, no un array duplicado.
- "Cómo funciona": layout asimétrico `sm:grid-cols-5` (3/5 entrenador — 4 pasos con conector /
  2/5 alumno — 3 pasos en panel compacto), copy final ya confirmado en el spec.
- Metadata: `title`, `description`, `openGraph` (sin `og:image`, no hay asset).
- Mockup del dashboard se mantiene sin cambios de contenido.

## Task List

### Fase 1: Verificación previa (antes de tocar el archivo)

- [ ] **Task 1: Revisar `app/layout.tsx` — metadata existente**
  - **Descripción:** Resuelve la Open Question #4 del spec. Leer `app/layout.tsx` para
    confirmar si ya exporta `metadata` (title template, etc.) con la que el `metadata` nuevo
    de `app/page.tsx` deba componer en vez de chocar (Next.js hace merge de metadata por
    segmento — un `title` en `page.tsx` sobreescribe el de `layout.tsx` salvo que se use
    `title.template`).
  - **Acceptance:** Se sabe exactamente qué exporta `layout.tsx` hoy y si hace falta ajustar
    el `metadata` de `page.tsx` para no duplicar/chocar (ej. si `layout.tsx` ya define
    `title.template`, el `title` de `page.tsx` debe ser solo la parte variable).
  - **Verify:** Lectura directa del archivo, sin ambigüedad.
  - **Dependencies:** None.
  - **Files:** `app/layout.tsx` (solo lectura).
  - **Scope:** XS.

### Fase 2: Hero + metadata

- [ ] **Task 2: Navbar + Hero + `export const metadata`**
  - **Descripción:** En `app/page.tsx`: agregar `export const metadata: Metadata` (title,
    description, openGraph con `NEXT_PUBLIC_APP_URL`, ajustado según lo que salga de Task 1).
    Reemplazar el badge del hero (`🎯 14 días gratis · Sin tarjeta de crédito` →
    `🚀 Beta gratuita · Sin tarjeta de crédito`), el texto bajo el botón (quitar mención de
    precio: `14 días de prueba gratis. Luego desde $12.000 ARS/mes.` →
    `Acceso completo, gratis durante la beta. Sin tarjeta, sin compromiso.`), y el texto del
    botón principal (`Crear cuenta gratis` → `Unirme a la beta gratuita`). Navbar sin cambios
    de contenido (ya dice "Iniciar sesión" / "Empezar gratis" → `/register`, no menciona
    precio).
  - **Acceptance:**
    - [ ] `metadata` exportado, sin conflicto con `app/layout.tsx`.
    - [ ] Hero sin ninguna mención a un monto en pesos.
    - [ ] Botón del hero apunta a `/register` con el texto nuevo.
  - **Verify:** `npx tsc --noEmit`.
  - **Dependencies:** Task 1.
  - **Files:** `app/page.tsx`.
  - **Scope:** S.

### Fase 3: Cómo funciona (sección nueva)

- [ ] **Task 3: Sección "Cómo funciona" con layout asimétrico**
  - **Descripción:** Nueva sección entre features y pricing. Contenedor `sm:grid-cols-5`
    (mobile: 1 columna, entrenador primero). Bloque entrenador `sm:col-span-3`: `<h3>Para vos,
    entrenador</h3>` + `<ol>` de 4 pasos con círculos numerados llenos (`h-10 w-10`, fondo
    `#534AB7`, texto blanco) conectados por línea vertical fina entre pasos, título en bold +
    descripción en `text-gray-500`. Bloque alumno `sm:col-span-2`, separado por `border-l`
    sutil (`rgba(0,0,0,0.08)`) desde `sm:`: `<h3>Para tus alumnos</h3>` dentro de un panel con
    fondo `rgba(83,74,183,0.04)`, `<ol>` de 3 pasos con números más chicos (`h-7 w-7`, sin
    conector), texto `text-sm`. Copy exacto (4 pasos entrenador, 3 pasos alumno) tal cual está
    en `specs/landing-page.md`, sección "Copy real".
  - **Acceptance:**
    - [ ] 4 pasos entrenador + 3 pasos alumno, copy exacto del spec, sin parafrasear.
    - [ ] El desbalance de alto entre bloques se ve intencional (paneles de distinto
      tratamiento visual), no como grilla rota con hueco.
    - [ ] Un solo `<h3>` por bloque (2 en total), `<ol>` (no `<ul>`) para los pasos.
    - [ ] Mobile: apila entrenador primero, alumno después, sin el divisor (no aplica a 1
      columna).
  - **Verify:** `npx tsc --noEmit` + captura visual en 375px y 1280px (Browser tool) para
    confirmar que el layout asimétrico se lee como intencional.
  - **Dependencies:** Task 2 (mismo archivo, evita conflictos de edición).
  - **Files:** `app/page.tsx`.
  - **Scope:** M — es la sección con más superficie visual nueva del plan.

### Fase 4: Pricing + CTA final

- [ ] **Task 4: Pricing reframed + CTA final**
  - **Descripción:** Import `PLANS` de `lib/plans.ts`, reemplazar el array `[{key: "starter",
    price: "12.000", ...}, ...]` hardcodeado por un `Object.entries(PLANS)` (o mapeo
    equivalente) que lea `name`/`price`/`maxStudents` de ahí. Agregar badge de sección arriba
    del grid: `Actualmente en beta gratuita · Los planes pagos llegan más adelante`. Cambiar
    subcopy (`14 días gratis en cualquier plan...` → `Estos son los planes que vendrán cuando
    termine la beta. Por ahora, acceso completo gratis.`). Cada card: el `<Link
    href="/register">Empezar prueba gratis</Link>` pasa a `<div>` (o `<span>`) no clickeable
    con texto `Disponible próximamente`, estilo visualmente deshabilitado (opacidad reducida,
    sin hover). Sección "CTA final": título `Sumate a la beta gratuita`, subcopy `Probá
    TrackFit Pro gratis mientras seguimos construyendo. Sin tarjeta, sin compromiso.`, botón
    `Crear mi cuenta` → `/register` (ya así, sin cambio de destino). Footer sin cambios.
  - **Acceptance:**
    - [ ] Precios/nombres/límites de alumnos vienen de `PLANS`, no de un array paralelo.
    - [ ] Badge de "beta gratuita" visible arriba del grid de pricing.
    - [ ] Ningún CTA dentro de las cards de pricing es un elemento interactivo/clickeable.
    - [ ] CTA final sin mención de precio, apunta a `/register`.
  - **Verify:** `npx tsc --noEmit` + inspección visual de que las 3 cards muestran los mismos
    valores que `lib/plans.ts` (Starter $12.000/10, Pro $20.000/30, Elite $35.000/50).
  - **Dependencies:** Task 3 (mismo archivo).
  - **Files:** `app/page.tsx`.
  - **Scope:** S.

### Checkpoint: Fases 2–4
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] Lectura completa de `app/page.tsx` de punta a punta confirmando que no quedó ningún
  fragmento de copy viejo (precio activo, "prueba gratis" ambiguo) sin reemplazar.

### Fase 5: QA end-to-end (criterios de éxito del spec)

- [ ] **Task 5: Verificación manual completa**
  - **Descripción:** Ejecutar la lista de "Testing / Verificación" del spec con el navegador
    real (Browser tool):
    1. Visitante sin sesión → `/` muestra la landing completa, sin redirect.
    2. Sesión activa (login de prueba) → `/` redirige a `/dashboard` sin flash de landing
       (confirma que no se rompió el guard existente).
    3. Click en "Unirme a la beta gratuita" (hero) y en "Crear mi cuenta" (CTA final) → ambos
       llegan a `/register`; completar el form con datos de prueba y confirmar que crea la
       cuenta trainer y redirige a `/login?registered=1`.
    4. Responsive en 375px y 1280px — ninguna sección rompe layout, "Cómo funciona" se lee
       bien en ambos.
    5. Grep manual de `$`, `ARS`, `cobra`, `pago` sobre el `app/page.tsx` final — confirmar que
       las únicas ocurrencias están dentro de la sección de pricing (precios de referencia),
       ninguna en hero/CTA final.
    6. Inspeccionar el `<head>` renderizado (devtools) para confirmar `title`/`description`/
       `og:*` presentes.
  - **Acceptance:** Los 6 puntos verificados con evidencia (capturas o confirmación explícita
    de cada uno), no solo "debería andar".
  - **Verify:** Reporte de resultado de cada uno de los 6 puntos.
  - **Dependencies:** Task 4.
  - **Files:** ninguno (solo verificación).
  - **Scope:** S.

### Checkpoint final
- [ ] Todos los Success Criteria del spec cumplidos con evidencia real.
- [ ] Cuenta trainer de prueba creada durante el QA identificada — decidir con el usuario si
  se borra o se deja (no es dato sensible de un tercero, pero no queda implícito que haya que
  eliminarla sin confirmar).

## Paralelización

Todo el trabajo de contenido (Tasks 2–4) cae en el mismo archivo (`app/page.tsx`) — no hay
paralelización real posible entre ellas sin generar conflictos de edición. Se ejecutan en
orden estrictamente secuencial: Task 1 → Task 2 → Task 3 → Task 4 → Task 5.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| `app/layout.tsx` ya define metadata con `title.template` y el nuevo `title` de `page.tsx` queda con formato raro (ej. duplicando "TrackFit Pro") | Bajo | Task 1, verificación previa antes de escribir el metadata nuevo |
| Layout asimétrico de "Cómo funciona" termina leyéndose como error en vez de intencional | Medio | Verificación visual explícita en Task 3 (capturas en 2 breakpoints), no solo compilar |
| Se deja algún resto de copy con precio activo fuera de la sección de pricing | Medio (contradice el objetivo central del spec) | Grep explícito en Task 5, punto 5, sobre el archivo final |
| Cuenta de prueba creada en `/register` durante QA queda en producción sin que nadie decida qué hacer con ella | Bajo | Nombrado explícitamente en el Checkpoint final |

## Open Questions

Ninguna bloqueante — Task 1 resuelve la única pregunta abierta que quedaba del spec (metadata
de `layout.tsx`) como parte del propio plan, antes de escribir código.
