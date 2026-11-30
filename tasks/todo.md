# Todo: Edición de ejercicios globales por el admin

Plan completo: `tasks/plan.md`. Spec: `specs/exercise-library-admin-edit.md`.

## Fase 0 — Server Action (`updateGlobalExerciseAction`)
**Aclaración:** una Server Action no se puede invocar sin una UI real (necesita sesión/cookies
del navegador) — Fase 0 NO crea cuentas de prueba, solo implementa y revisa el código. La
primera ejecución real con cuentas de prueba (creadas y borradas en ese mismo checkpoint) pasa
a Fase 1.
- [x] Task 1: Implementar `updateGlobalExerciseAction` (autenticado → is_admin → is_global real → UPDATE → filas afectadas confirmadas). Sin tocar las 3 acciones existentes.

**Checkpoint 0 — COMPLETADO:** Código revisado con el mismo cuidado que si hubiera ejecución
real. Confirmado punto por punto: (1) el orden de los 3 checks corta correctamente en el
primero que falla, con fallback seguro (`data: null` en `.single()` sin fila → tratado como
fail-closed, no crashea); (2) el doble-check de admin replica exactamente la lógica booleana de
`requireAdmin()` en `app/admin/actions.ts`; (3) el `UPDATE` filtra solo por `id` (correcto,
`trainer_id` es `null` en los globales y ya se confirmó `is_global` en el check anterior); (4)
se verificó contra el código fuente real de `@supabase/postgrest-js`
(`node_modules/@supabase/postgrest-js/src/PostgrestQueryBuilder.ts:1571-1579`), no asumido, que
`.update(values, { count: "exact" })` es la firma correcta y que `count` viaja por el header
`Content-Range` de PostgREST — funciona sin necesidad de encadenar `.select()`. Sin ejecución
real todavía — esperado, no un gap (ver aclaración de la Fase 0 más arriba). `tsc`/`build`
limpios. Aviso antes de Fase 1.

## Fase 1 — UI (`ExerciseLibrary.tsx` + `library/page.tsx`)
- [x] Task 2: `library/page.tsx` — sumar `is_admin` a la query existente, pasar `isAdmin` como prop. **Hallazgo real: segundo consumidor no mapeado (`app/dashboard/routines/page.tsx`, pestaña "Biblioteca") — corregido con el mismo patrón. Fase 3 debe probar ambas rutas.**
- [x] Task 3: `ExerciseLibrary.tsx` — `canEdit = isOwn || (ex.is_global && isAdmin)`, badge "Compartida" (distinto de "Mío"), `ExerciseModal` conecta con `updateGlobalExerciseAction` cuando corresponde. Cuentas A (no-admin) y B (admin) + ejercicio global temporal creados y probados (5 casos, incluyendo bypass directo vía página de prueba temporal) — todo borrado al cerrar el checkpoint.

**Checkpoint 1 — COMPLETADO:** Botón/badge nuevos visibles solo para admin en globales,
verificado por DOM (no solo texto). Los 5 casos de la Fase 1 confirmados con evidencia de base
de datos, no solo mensajes de UI — incluyendo persistencia real del `youtube_url` editado por
B, releída de la base. Edición de ejercicios propios sin regresión. Cuentas A/B, ejercicio
temporal, la página de prueba `app/dashboard/qa-bypass-test/` y su script de setup — todos
borrados y verificados. `tsc`/`build` limpios (con `rm -rf .next` para limpiar un artefacto de
tipos desactualizado). Aviso antes de Fase 2.

## Fase 2 — Dark mode completo de `ExerciseLibrary.tsx`
- [x] Task 4: Dark mode de `ExerciseCard` — `var(--card-bg)`/`var(--card-border)`, badges "Mío"/"Compartida" evaluados y dejados sin `dark:` a propósito (7.72:1 y 4.84:1, contraste calculado y documentado en el spec, recalculado independientemente)
- [x] Task 5: Dark mode de `ExerciseModal` (labels, footer) — verificado con `getComputedStyle` real; chips de categoría/nivel autocontenidos sin cambios
- [x] Task 6: Dark mode de la vista principal (breadcrumb) — búsqueda ya cubierta por la regla global de inputs, sin cambios necesarios

**Checkpoint 2 — COMPLETADO:** Archivo completo verificado con `getComputedStyle` real en
375×812, dark y claro, en los **dos** consumidores (`/dashboard/library` y `/dashboard/
routines?tab=biblioteca`). Verificación hecha sobre un ejercicio global real, abierto e
inspeccionado, cerrado sin guardar — nunca tocado. Contraste de badges calculado y confirmado
exacto de forma independiente. Cuenta de prueba (temporalmente admin) borrada y verificada.
`tsc`/`build` limpios. Aviso antes de Fase 3.

## Fase 3 — QA final
- [x] Task 7: Verificación end-to-end con cuentas nuevas (A2 no-admin, B2 admin) + ejercicio global temporal. Los 7 puntos confirmados con evidencia de base de datos: sin botón/badge para A2, bypass de A2 bloqueado, regresión de A2 sobre lo propio funcionando, botón/badge + persistencia real en base para B2, B2 bloqueado al intentar tocar lo privado de A2, verificación visual dark+claro en 375×812, y los puntos 1/4 repetidos en `/dashboard/routines?tab=biblioteca` — idénticos en ambos consumidores. Hallazgo metodológico real (dos tabs comparten sesión, detectado antes de malinterpretarlo como bug) documentado en el spec.

**Checkpoint final — COMPLETADO:** Success Criteria del spec cumplidos con evidencia real
(marcados uno por uno). Ningún ejercicio global real de producción tocado — todo sobre
registros temporales. Cuentas A2/B2, ejercicio temporal, scripts de setup/cleanup y la página
`qa-bypass-test` — todos borrados y verificados, sin restos. `tsc`/`build` limpios en el
estado final.
