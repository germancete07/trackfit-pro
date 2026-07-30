# Todo: Modo "por tiempo" para ejercicios isométricos

Plan completo: `tasks/plan.md`. Spec: `specs/isometric-time-mode.md`.

## Fase 0 — Riesgo de fuente (primero, aislado)
- [ ] Task 0: Verificar cobertura del glifo ″ (U+2033) en la fuente Inter registrada

**Checkpoint 0:** ″ confirmado legible visualmente en PDF (o corregido y re-confirmado).

## Fase 1 — Fundaciones
- [ ] Task 1: `supabase/migration_v37.sql` (measure_type, target_seconds, actual_seconds)
- [ ] Task 2: `lib/repsParsing.ts` (isValidTargetSeconds/isValidActualSeconds) + `lib/types.ts`

**Checkpoint 1:** `npx tsc --noEmit` limpio. Migración aplicada y confirmada por el usuario.

## Fase 2 — Armador
- [ ] Task 3: `lib/assignRoutine.ts` copia measure_type/target_seconds
- [ ] Task 4: Toggle Reps/Tiempo + TimeChips en `TemplateForm.tsx`
- [ ] Task 5: Persistencia en `app/dashboard/templates/actions.ts`
- [ ] Task 6: Copia al asignar — 4 funciones en 2 archivos, verificado por grep:
      `createAssignmentAction`, `regenerateSessionsAction`,
      `updateAssignmentTrainingDaysAction` (en `routines/assign/[templateId]/actions.ts`) +
      `quickAssignAction` (en `routines/actions.ts`). Un 4º archivo
      (`students/[id]/page.tsx`) también aparece en el grep pero queda excluido a propósito
      (solo lectura, no necesita measure_type/target_seconds) — ver plan.md para el detalle.

**Checkpoint 2:** `tsc`/`build` limpios. Rutina de prueba con bloque mixto reps+tiempo
guardada y asignada, verificada en base.

## Fase 3 — Carga del alumno
- [ ] Task 7: `ExerciseLogger.tsx` (+ verificar select de `my-sessions/[id]/page.tsx`)

**Checkpoint 3:** `tsc`/`build` limpios. Sesión de prueba logueada con exercises mixtos,
peso opcional en modo tiempo confirmado, peso sigue obligatorio en modo reps.

## Fase 4 — QA end-to-end
- [ ] Task 8: RLS con 2 usuarios de prueba sobre `exercise_logs` (columnas nuevas)
- [ ] Task 9: Bloque mixto reps+tiempo con usuarios descartables, verificación en base
- [ ] Task 10: No-regresión — rutina real de Nicolás Gelmi en PDF/lista, sin tocar código ahí
- [ ] Task 11: Glifo ″ con dato NUEVO (no Gelmi) + limpieza final de datos/usuarios de prueba

**Checkpoint final:** todos los criterios de éxito del spec cumplidos con evidencia real.
Reporte de qué se probó y con qué resultado. Datos de prueba de todas las fases eliminados.
