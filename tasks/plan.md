# Implementation Plan: Modo "por tiempo" para ejercicios isométricos

Spec de referencia: `specs/isometric-time-mode.md` (aprobado).

## Overview

Agregar un modo `time` (segundos) alternativo a `reps` por ejercicio, elegido por el trainer
al armar la rutina. Requiere: una migración aditiva (`migration_v37.sql`), extender los tipos
y helpers compartidos, un toggle + UI de segundos en `TemplateForm.tsx`, persistencia en las
server actions que ya tocan `template_exercises`/`exercises`, y UI equivalente en
`ExerciseLogger.tsx` con la excepción de peso opcional en modo tiempo. Mismo patrón exacto que
la fase 1 de reps-por-serie — mismos archivos, misma forma de migración, mismo proceso de QA.

## Decisiones de arquitectura (heredadas del spec, no reabrir)

- Columnas nuevas y separadas (`measure_type`, `target_seconds`, `actual_seconds`), no
  reinterpretar `target_reps`/`actual_reps`.
- `reps` (texto) sigue siendo la fuente de verdad para PDF/biblioteca/sesión manual no
  tocados, serializado con `″` (U+2033) real para modo tiempo.
- Rango: objetivo 5–60s, real 3–60s. Peso opcional solo en modo tiempo.
- Reutilizar `parseRepsText`/`formatTargetsToReps` de `lib/repsParsing.ts` (genéricos por
  dentro) — solo se agregan validadores de rango nuevos (`isValidTargetSeconds`/
  `isValidActualSeconds`).

## Riesgo a resolver primero (fail fast)

El spec identificó un riesgo concreto: el subset `latin` de Inter (`@fontsource/inter`, usado
hoy en `RoutineExportModal.tsx`) puede no incluir el glifo `″` (U+2033, bloque "General
Punctuation", fuera de Latin/Latin-1). Si falta, ningún PDF con ejercicios en modo tiempo se
va a ver bien, sin importar qué tan bien esté el resto de la feature. Se verifica ANTES de
tocar UI (Task 0), de forma aislada — no depende de nada del resto del plan, así que si falla
se puede arreglar (o decidir el subset correcto) sin haber invertido tiempo en el toggle/UI.

## Task List

### Fase 0: Riesgo de fuente (aislado, primero)

- [ ] **Task 0: Verificar cobertura del glifo ″ en la fuente Inter registrada**
  - **Descripción:** Script standalone (Node, `@react-pdf/renderer` server-side, igual patrón
    que se usó para el QA de export a PDF en la fase de reps) que renderiza un PDF mínimo con
    el carácter `″` real usando `public/fonts/Inter-Regular.woff`, y lo abre en el Browser
    tool para confirmar visualmente que se ve el símbolo (no un tofu box `□` ni vacío).
  - **Acceptance:**
    - [ ] El PDF generado muestra `″` correctamente al inspeccionarlo visualmente.
    - [ ] Si NO se ve bien: identificar y aplicar el fix (subset `latin-ext` de
      `@fontsource/inter`, o el archivo completo sin subset) y volver a verificar, antes de
      seguir con cualquier otra tarea.
  - **Verify:** Captura de pantalla del PDF de prueba mostrando `″` legible.
  - **Dependencies:** None.
  - **Files:** ninguno del repo todavía (script temporal en `scripts/`, se borra al terminar;
    `public/fonts/*` solo si hace falta reemplazar el subset).
  - **Scope:** XS.

### Checkpoint: Fase 0
- [ ] Glifo `″` confirmado legible en PDF con la fuente actual (o corregido y re-confirmado).
- [ ] Sin este checkpoint en verde, no se avanza a Fase 1 — es la base de uno de los
  criterios de éxito del spec.

### Fase 1: Fundaciones (schema, tipos, helpers)

- [ ] **Task 1: `supabase/migration_v37.sql`**
  - **Descripción:** `measure_type text NOT NULL DEFAULT 'reps' CHECK (IN ('reps','time'))`
    en `template_exercises`/`exercises`/`exercise_logs`; `target_seconds integer[]` en
    `template_exercises`/`exercises`; `target_seconds`/`actual_seconds integer[]` en
    `exercise_logs`. Aditiva, sin backfill, sin cambios de RLS (mismo criterio que v35).
  - **Acceptance:**
    - [ ] SQL completo mostrado al usuario antes de pedir que la corra.
    - [ ] Confirmación de que corrió sin errores en el SQL Editor de Supabase.
  - **Verify:** Query de lectura post-migración confirmando que las columnas existen con los
    defaults correctos sobre una fila real.
  - **Dependencies:** None.
  - **Files:** `supabase/migration_v37.sql`.
  - **Scope:** XS.

- [ ] **Task 2: Helpers y tipos compartidos**
  - **Descripción:** `lib/repsParsing.ts` gana `isValidTargetSeconds`/`isValidActualSeconds`
    (5–60 / 3–60). `lib/types.ts`: `TemplateExercise`/`Exercise` ganan `measure_type:
    "reps" | "time"` y `target_seconds: number[] | null`; `ExerciseLog` gana `measure_type` y
    `target_seconds`/`actual_seconds`.
  - **Acceptance:**
    - [ ] Los 3 tipos reflejan exactamente las columnas de Task 1.
    - [ ] `isValidTargetSeconds`/`isValidActualSeconds` con los mismos límites que sus
      contrapartes de reps (enteros, rango cerrado).
  - **Verify:** `npx tsc --noEmit` limpio (nada los usa todavía, así que solo valida sintaxis
    de los tipos/funciones nuevas).
  - **Dependencies:** Task 1 (los nombres/tipos de columna deben coincidir).
  - **Files:** `lib/repsParsing.ts`, `lib/types.ts`.
  - **Scope:** XS.

### Checkpoint: Fase 1
- [ ] `npx tsc --noEmit` limpio.
- [ ] Migración aplicada y confirmada por el usuario.

### Fase 2: Armador (`TemplateForm.tsx` + persistencia)

- [ ] **Task 3: `lib/assignRoutine.ts` — copiar measure_type/target_seconds al asignar**
  - **Descripción:** `DbExercise` gana `measure_type`/`target_seconds`. `buildExerciseRows`
    los copia a la fila de `exercises`, igual que ya copia `target_reps`.
  - **Acceptance:** Una sesión generada por una asignación conserva el modo y los segundos
    objetivo del `template_exercises` de origen.
  - **Verify:** `npx tsc --noEmit`.
  - **Dependencies:** Task 2.
  - **Files:** `lib/assignRoutine.ts`.
  - **Scope:** XS.

- [ ] **Task 4: Toggle Reps/Tiempo + `TimeChips` en `TemplateForm.tsx`**
  - **Descripción:** Selector de modo por ejercicio (pills, mismo estilo que bloque A–E).
    En modo tiempo: input rápido "Tiempo (seg)" + `TimeChips` (mismo componente/interacción
    que `RepsChips`, validando 5–60), aviso de descalce contra `sets`, resumen colapsado
    `{sets}×{seg}″`. `handleSubmit` bifurca la validación de descalce/rango según
    `measure_type` de cada ejercicio. Al serializar a texto (`reps`), usar `″` real
    (U+2033) para modo tiempo.
  - **Acceptance:**
    - [ ] Cambiar el toggle a "Tiempo" reemplaza la sección de reps por la de segundos sin
      perder los demás campos del ejercicio.
    - [ ] Guardar con descalce (`target_seconds.length !== sets`) bloquea, mismo criterio
      que reps.
    - [ ] Guardar con éxito persiste `measure_type: "time"`, `target_seconds`, y `reps`
      (texto) con `″` real — no `"` ASCII.
  - **Verify:** `npx tsc --noEmit` + prueba manual en navegador (crear ejercicio en modo
    tiempo, confirmar chips/resumen/bloqueo).
  - **Dependencies:** Task 2.
  - **Files:** `components/trainer/TemplateForm.tsx`.
  - **Scope:** M (un solo archivo, pero es la tarea más grande del plan — mismo patrón que
    la fase 1, donde el rediseño de este archivo también fue una tarea propia).

- [ ] **Task 5: Persistencia — `app/dashboard/templates/actions.ts`**
  - **Descripción:** `createTemplateAction`/`updateTemplateAction`/`duplicateTemplateAction`/
    `saveSessionAsTemplateAction` agregan `measure_type`/`target_seconds` a los inserts de
    `template_exercises`, manteniendo `reps` (texto) como ya viene del form.
  - **Acceptance:** Las 4 acciones persisten `measure_type`/`target_seconds` correctamente.
  - **Verify:** `npx tsc --noEmit`.
  - **Dependencies:** Task 2, Task 4 (necesita el shape final de `ExDraft`).
  - **Files:** `app/dashboard/templates/actions.ts`.
  - **Scope:** S.

- [ ] **Task 6: Copia al asignar — 4 funciones en 2 archivos (verificado por grep, no por
  memoria — mismo tipo de descuido que costó caro con policies/triggers duplicados)**
  - **Descripción:** Confirmado con `grep -rn 'from("template_exercises")'` sobre todo el
    repo (no solo sobre los archivos que "se supone" son los correctos) que existen
    exactamente 4 funciones en 2 archivos que seleccionan `template_exercises` para generar
    `exercises` de una sesión — mismos 4 sitios que se tocaron en la fase 1 para
    `target_reps`:
    - `app/dashboard/routines/assign/[templateId]/actions.ts`: `createAssignmentAction`
      (L12), `regenerateSessionsAction` (L219), `updateAssignmentTrainingDaysAction` (L328).
    - `app/dashboard/routines/actions.ts`: `quickAssignAction` (L67).
    Las 4 agregan `measure_type, target_seconds` al `select` y al tipo `RawExercise`/`RawEx`
    local de cada función.
  - **Nota — un 4º archivo existe pero NO es parte de esta tarea:**
    `app/dashboard/students/[id]/page.tsx` también hace `.from("template_exercises")`
    (el mismo grep lo encontró), pero es una query de solo lectura para el resumen
    "Estructura de la rutina" (que solo muestra `ex.name`, sin sets/reps) y para alimentar
    `RoutineExportModal` — que ya cae al fallback de `reps` (texto) sin necesitar leer
    `measure_type`/`target_seconds` (ver spec, sección de compatibilidad con PDF). No
    requiere cambios. Se deja documentado acá para que quede explícito que se revisó y se
    excluyó a propósito, no que se pasó por alto.
  - **Acceptance:** Asignar o regenerar una rutina con ejercicios en modo tiempo conserva el
    modo/segundos en las `exercises` generadas (ya cubierto por `buildExerciseRows` de
    Task 3, esto solo asegura que el dato llegue hasta ahí) — en las 4 funciones, no en un
    subconjunto de ellas.
  - **Verify:** `npx tsc --noEmit` + re-correr el mismo grep después del cambio, confirmando
    que las 4 ocurrencias (y solo esas 4, más la de `templates/actions.ts` de Task 5) tienen
    `measure_type, target_seconds` en su `select`.
  - **Dependencies:** Task 3.
  - **Files:** `app/dashboard/routines/actions.ts`,
    `app/dashboard/routines/assign/[templateId]/actions.ts`.
  - **Scope:** S.

### Checkpoint: Fase 2
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] Prueba manual: crear rutina con un bloque que mezcle un ejercicio en modo reps y otro
  en modo tiempo, guardar, asignar a un alumno de prueba, confirmar en la base que
  `measure_type`/`target_seconds` llegaron correctos a `exercises`.

### Fase 3: Carga del alumno

- [ ] **Task 7: `ExerciseLogger.tsx` (+ verificar el select de `my-sessions/[id]/page.tsx`)**
  - **Descripción:** Por ejercicio en modo tiempo: etiqueta "Serie N · Objetivo: X segundos",
    input de segundos en vez de reps (prioridad de prefill: `actual_seconds[i]` →
    `target_seconds[i]` → fallback parseando `reps` texto → default). `toggleSetCheck`: en
    modo tiempo el gate exige solo tiempo válido (3–60s), el peso deja de bloquear el tilde;
    en modo reps sin cambios. El upsert a `exercise_logs` incluye `measure_type` (snapshot) y
    `target_seconds`/`actual_seconds` cuando corresponde. Confirmar que el `select("*, ...")`
    de la page ya trae las columnas nuevas por el wildcard (no debería requerir cambio, pero
    se verifica).
  - **Acceptance:**
    - [ ] Ejercicio en modo tiempo muestra objetivo en segundos y pide segundos, no reps.
    - [ ] Tildar sin tiempo válido se bloquea; tildar sin peso (modo tiempo) NO se bloquea.
    - [ ] Ejercicio en modo reps se comporta exactamente igual que antes de este cambio
      (peso obligatorio, sin regresión).
  - **Verify:** `npx tsc --noEmit` + prueba manual (sesión con exercises mixtos reps/tiempo).
  - **Dependencies:** Task 2, Task 6 (necesita que las `exercises` de la sesión ya traigan
    `measure_type`/`target_seconds`).
  - **Files:** `components/student/ExerciseLogger.tsx`,
    `app/dashboard/my-sessions/[id]/page.tsx` (probablemente sin cambios, solo verificación).
  - **Scope:** M.

### Checkpoint: Fase 3
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] Prueba manual: loguear una sesión con un ejercicio en modo tiempo (tildar sin peso) y
  uno en modo reps (peso sigue obligatorio) en la misma sesión.

### Fase 4: QA end-to-end (criterios de éxito del spec)

- [ ] **Task 8: RLS — 2 usuarios de prueba sobre `exercise_logs` con columnas nuevas**
  - **Descripción:** Reusar el patrón de usuarios descartables ya usado en `migration_v36`
    QA — confirmar que un alumno ajeno sigue sin poder escribir `exercise_logs` con
    `measure_type`/`target_seconds`/`actual_seconds`, y que el dueño sí puede.
  - **Acceptance:** Caso malicioso rechazado, caso legítimo funciona, con las columnas nuevas
    incluidas en el payload.
  - **Verify:** Script de prueba con output real (no "debería andar").
  - **Dependencies:** Task 1.
  - **Files:** ninguno (script temporal).
  - **Scope:** S.

- [ ] **Task 9: Bloque mixto reps + tiempo, con usuarios descartables**
  - **Descripción:** Recrea el criterio de éxito del spec: rutina con un bloque que mezcla
    ambos modos, guardado, asignación, logueo del alumno, verificación en base.
  - **Acceptance:** Ambos ejercicios validan su propio rango/descalce de forma
    independiente; el guardado persiste `measure_type` + el par de columnas correcto para
    cada uno.
  - **Verify:** Prueba en navegador + query de verificación en Supabase.
  - **Dependencies:** Task 4, Task 5, Task 6, Task 7.
  - **Files:** ninguno (datos de prueba).
  - **Scope:** S.

- [ ] **Task 10: No-regresión en superficies no tocadas**
  - **Descripción:** El ejercicio isométrico real de Nicolás Gelmi (`reps='20"-25"'`, comilla
    ASCII, sin `measure_type` — default `'reps'`) se sigue mostrando igual en PDF export y en
    la lista de rutinas, sin tocar código ahí.
  - **Acceptance:** Sin cambios visuales/de comportamiento en esas dos superficies para datos
    preexistentes.
  - **Verify:** Export a PDF de esa rutina real (solo lectura) + inspección visual, igual que
    en el QA de la fase de export a PDF.
  - **Dependencies:** Ninguna técnica, pero se hace al final para confirmar que nada de lo
    nuevo rompió el camino viejo.
  - **Files:** ninguno.
  - **Scope:** XS.

- [ ] **Task 11: Glifo ″ con dato NUEVO + limpieza final**
  - **Descripción:** Repetir la verificación de Task 0 pero con un ejercicio en modo tiempo
    creado a través del flujo real (no el script standalone) — confirmar que `reps` quedó
    serializado con `″` real en la base, exportar esa rutina a PDF y confirmar visualmente.
    Cerrar limpiando todos los usuarios/datos de prueba de las Fases 0/4.
  - **Acceptance:** `″` (U+2033) visible correctamente en el PDF de un dato generado por la
    UI real (no por el script aislado de Task 0, no por el dato viejo de Gelmi).
  - **Verify:** Captura de pantalla del PDF + query confirmando el carácter exacto guardado
    en `reps` (`SELECT reps FROM template_exercises WHERE ...`, comparar código de punto
    Unicode, no solo mirar el string).
  - **Dependencies:** Task 4, Task 9.
  - **Files:** ninguno.
  - **Scope:** XS.

### Checkpoint: Fase 4 (final)
- [ ] Todos los criterios de éxito del spec cumplidos y verificados con evidencia real.
- [ ] Usuarios/datos de prueba de todas las fases eliminados de producción.
- [ ] Reporte final: qué se probó, con qué resultado, qué quedó pendiente (si algo).

## Paralelización

- **Independiente / paralelizable:** Task 0 (riesgo de fuente) no depende de nada — puede
  correr en paralelo con Task 1 (migración). Task 5 y Task 6 tocan archivos distintos sin
  estado compartido — paralelizables entre sí una vez cerrada Task 4.
- **Secuencial obligatorio:** Task 1 → Task 2 → (Task 3, Task 4) → Task 5/6 → Task 7 → Fase 4.
  La migración es a única puerta de entrada real: nada de Fase 2/3 tiene sentido sin las
  columnas ya existiendo.
- **Necesita coordinación:** Task 4 define el shape final de `ExDraft` (incluye
  `measure_type`/`target_seconds`) que Task 5 consume — si se paralelizan, acordar el shape
  antes de escribir Task 5.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Subset de fuente Inter sin glifo `″` (U+2033) | Alto — el PDF de cualquier ejercicio en modo tiempo se vería mal | Task 0, aislado y primero, antes de invertir tiempo en UI |
| Confundir validadores de reps vs. tiempo en algún punto (ej. usar `isValidTargetRep` sobre segundos) | Medio — guardaría datos fuera de rango silenciosamente | Nombres explícitos y distintos (`isValidTargetSeconds` vs. `isValidTargetRep`), bifurcación explícita por `measure_type` en cada validación |
| Numeración de migración pisando otra en curso (pasó una vez con un worktree desactualizado) | Medio | Confirmar `ls supabase/migration_v3*.sql` inmediatamente antes de escribir el archivo (ya confirmado: v37 es el próximo) |
| Scope creep hacia PDF export / sesión manual / exercise_library | Bajo–Medio | Cada task lista explícitamente qué archivos toca; ninguno de esos tres aparece en la lista |
| RLS con columnas nuevas no cubiertas por policies existentes | Bajo (son aditivas, RLS es a nivel de fila) pero se verifica igual, no se asume | Task 8 |

## Open Questions

Ninguna — todas las decisiones del spec están cerradas. Si surge algo durante la
implementación (p. ej. el fix exacto para el riesgo de fuente en Task 0), se documenta ahí
mismo y se resuelve antes de continuar, sin volver a esta fase de plan.
