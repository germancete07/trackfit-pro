# Implementation Plan: Sección "Por qué TrackFit Pro"

Spec de referencia: `specs/landing-why-trackfit.md` (aprobado).

## Overview

Insertar una sección estática nueva en `app/page.tsx`, entre el mockup y Features: 4 cards en
grid `grid-cols-1 sm:grid-cols-2`, copy fijo ya confirmado (incluida la corrección del bloque
2), chip de ícono circular sólido `#534AB7` con el emoji de cada bloque. Un solo archivo
tocado, sin lógica de negocio, sin JS nuevo, sin dependencias entre sistemas — por eso el plan
es corto: una tarea de implementación + una de verificación, sin fases intermedias.

## Architecture Decisions

- Reutilizar el patrón de card ya establecido (`rounded-2xl`, `rgba(255,255,255,0.85)`,
  `border: 0.5px solid rgba(0,0,0,0.07)`, `backdropFilter: blur(8px)`) — no se crea un cuarto
  lenguaje visual de card en la página.
- Diferenciación visual respecto a Features vía chip de ícono circular sólido (no tenue) +
  padding mayor (`p-6`) — confirmado por el usuario como la forma correcta de evitar que se
  sienta redundante con Features.
- Sin animación de entrada (fuera de alcance, confirmado en el spec) y sin `"use client"` —
  sección 100% estática dentro de un Server Component que ya lo es.

## Task List

### Task 1: Insertar la sección en `app/page.tsx`

**Descripción:** Agregar `<section>` nueva entre el cierre de `{/* ── App mockup ── */}` y la
apertura de `{/* ── Features ── */}` (línea ~157-159 hoy), con el `<h2>` "Por qué TrackFit
Pro" y el grid de 4 cards, usando exactamente la estructura de referencia del spec (copy con
el bloque 2 ya corregido).

**Acceptance criteria:**
- [ ] Las 4 cards muestran el copy exacto del spec, carácter por carácter (incluye 🇦🇷, guiones
  largos, y el cuerpo corregido del bloque 2).
- [ ] Orden de secciones en el DOM: Hero → Mockup → Por qué TrackFit Pro → Features → Cómo
  funciona → Pricing → CTA final.
- [ ] Emoji de cada chip con `aria-hidden="true"`.
- [ ] Grid `grid-cols-1 sm:grid-cols-2`, sin breakpoint adicional a 4 columnas.

**Verification:**
- [ ] `npx tsc --noEmit` limpio.
- [ ] `npm run build` limpio.

**Dependencies:** None.

**Files likely touched:**
- `app/page.tsx`

**Estimated scope:** S (1 archivo, una sección nueva autocontenida).

### Checkpoint: Task 1
- [ ] `tsc`/`build` limpios antes de pasar a verificación manual.

### Task 2: Verificación manual (Browser tool)

**Descripción:** Ejecutar la lista de "Testing / Verificación" del spec en el navegador real.

**Acceptance criteria:**
- [ ] Orden de secciones confirmado visualmente/por DOM.
- [ ] Copy renderizado coincide con el spec (comparación textual, no solo visual — usar
  `get_page_text` o extracción de `textContent` para comparar carácter por carácter, dado que
  ya hubo un error de copy en una tarea anterior por no verificarlo así).
- [ ] Sin overflow horizontal en 375/768/1024/1280px.
- [ ] Grid 1 columna en mobile, 2×2 desde `sm:`; cards de altura razonable (no muy dispares
  entre sí en la misma fila).
- [ ] Chip de ícono circular sólido `#534AB7` visible y legible con el emoji correspondiente.

**Verification:**
- [ ] Reporte de resultado de cada punto, con evidencia (screenshot si el Browser pane está
  disponible; si no, DOM/JS como en tareas anteriores).

**Dependencies:** Checkpoint Task 1.

**Files likely touched:** ninguno (solo verificación).

**Estimated scope:** S.

### Checkpoint: Complete
- [ ] Todos los Success Criteria del spec cumplidos con evidencia real.
- [ ] Copy confirmado sin ninguna variación respecto a lo aprobado (incluida la corrección del
  bloque 2).

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Copy renderizado difiere sutilmente del confirmado (typo, emoji faltante, guión corto en vez de largo) | Medio — ya pasó una ronda de corrección de copy en esta misma tarea | Comparación textual explícita en Task 2, no solo inspección visual |
| Cards de alturas muy dispares en el grid 2×2 por diferencia de longitud entre bloques 1/4 (más largos) y 2/3 (más cortos) | Bajo | Verificación visual explícita en Task 2; CSS Grid ya alinea por fila por default, no debería requerir ajuste |
| Sección se inserta en el lugar equivocado del archivo (antes del mockup o después de Features por error de edición) | Bajo pero alto costo si pasa desapercibido | Acceptance criteria de Task 1 exige confirmar el orden completo de secciones, no solo que la nueva exista |

## Open Questions

Ninguna — spec aprobado sin pendientes.
