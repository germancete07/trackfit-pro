# Spec: Modo "por tiempo" para ejercicios isométricos (fase 2 de reps-por-serie)

## Estado
✅ Revisado y aprobado por el usuario. Decisiones cerradas — ver "Decisiones" abajo.
Listo para pasar a plan/tasks.

## Contexto

Fase 1 (ya en producción) agregó reps estructuradas por serie: `target_reps`/`actual_reps`
(`integer[]`) en `template_exercises`, `exercises` y `exercise_logs`, con UI en
`TemplateForm.tsx` (chips editables) y `ExerciseLogger.tsx` (objetivo + carga real por serie).
Ver `CLAUDE.md` y `supabase/migration_v35.sql`.

Problema que motiva esta fase 2: los ejercicios isométricos (plancha, dead hang, wall-sit,
etc.) no se miden en repeticiones sino en **tiempo sostenido**. Hoy se fuerza todo a reps,
y ya existe evidencia real de esto en producción — la rutina de Nicolás Gelmi tiene un
ejercicio literalmente cargado como `reps = '20"-25"'` (el trainer usó comillas para simular
segundos dentro de un campo pensado para reps, ver migración v35 QA). Esta feature le da un
lugar real a esa necesidad.

## Objetivo

El trainer, al armar una rutina, puede elegir para **cada ejercicio individualmente** si se
mide en **repeticiones** o en **tiempo (segundos)** por serie. Esta elección:
- Es una propiedad de esa instancia del ejercicio dentro de la rutina (`template_exercises`/
  `exercises`), **no** una propiedad fija del ejercicio en la biblioteca (`exercise_library`) —
  el mismo "Plancha" puede ser reps en una rutina y tiempo en otra.
- Determina qué UI se muestra en el armador (chips de reps vs. chips de segundos) y en la
  pantalla de carga del alumno (objetivo en reps vs. en segundos, e input de carga real
  acorde).

**Éxito** = un trainer puede armar una rutina con ejercicios mixtos (algunos en reps, algunos
en tiempo) dentro del mismo día/bloque, el alumno ve y carga lo correcto según el modo de
cada ejercicio, y el historial guarda ambos con su objetivo asociado para poder comparar
después — igual que ya pasa con reps.

## Alcance (confirmado, no volver a preguntar)

- Solo `components/trainer/TemplateForm.tsx` (armador) + `components/student/ExerciseLogger.tsx`
  y `app/dashboard/my-sessions/[id]/page.tsx` (pantalla de carga del alumno).
- **Fuera de alcance**: `SessionForm.tsx`, `TrainerManualSessionModal.tsx`,
  `TrainerLogSessionModal.tsx` (sesión manual del trainer) — quedan en modo reps de texto
  libre como hoy, sin romperse (cambio de schema aditivo).
- **Fuera de alcance**: `RoutineExportModal.tsx` (PDF/imagen) — no se toca código ahí. Ver
  "Compatibilidad con superficies no tocadas" más abajo para cómo sigue funcionando igual.
- **Fuera de alcance**: cambiar el ejercicio en la biblioteca (`exercise_library`) para que
  tenga un modo por defecto. La elección vive únicamente en la instancia de rutina.
- **Fuera de alcance**: un tercer modo "Cardio" (rangos de hasta 30 minutos) surgió en la
  conversación pero queda para una tarea aparte. El schema de esta fase (`measure_type`,
  rangos de segundos 5–60/3–60) **no se diseña pensando en ese caso** — mismo criterio que se
  usó para dejar tiempo/isométricos afuera de la fase 1 de reps-por-serie en su momento. Si
  "Cardio" se encara después, es esperable que necesite su propio rango y posiblemente su
  propia migración, no una extensión forzada de este `measure_type`.

## Modelo de datos

Migración nueva (`supabase/migration_v37.sql`, aditiva, sin backfill — mismo patrón que v35):

- `template_exercises.measure_type text NOT NULL DEFAULT 'reps' CHECK (measure_type IN ('reps','time'))`
- `exercises.measure_type text NOT NULL DEFAULT 'reps' CHECK (measure_type IN ('reps','time'))`
- `exercise_logs.measure_type text NOT NULL DEFAULT 'reps' CHECK (measure_type IN ('reps','time'))`
  (snapshot al loggear, igual criterio que `target_reps` en `exercise_logs` — si el trainer
  cambia el modo del ejercicio después, el historial viejo no cambia retroactivamente)
- `template_exercises.target_seconds integer[]` (nullable)
- `exercises.target_seconds integer[]` (nullable)
- `exercise_logs.target_seconds integer[]` (nullable) — snapshot
- `exercise_logs.actual_seconds integer[]` (nullable) — segundos reales por serie, index-
  alineado con las series, igual que `actual_reps`

**Por qué columnas nuevas y no reinterpretar `target_reps`/`actual_reps`**: mezclar
"cantidad de reps" y "cantidad de segundos" en la misma columna obliga a que *todo* código
que la lea (incluido código fuera de alcance de esta tarea, como el 1RM estimado en
`app/dashboard/history/page.tsx` y las 4 copias más de `parseReps`/`epley`) sepa chequear
`measure_type` antes de interpretar el número — un olvido ahí produciría un "1RM" calculado
sobre segundos. Con columnas separadas, ese código simplemente no las toca y sigue
funcionando con `weight_kg`/`completed_sets`/`reps` de texto exactamente como hoy.

**Invariante**: para un ejercicio dado, exactamente un par de columnas es la fuente de
verdad según `measure_type` — `target_reps`/`actual_reps` si es `'reps'`,
`target_seconds`/`actual_seconds` si es `'time'`. El otro par queda `NULL`. `sets` aplica
igual en ambos modos (cantidad de series, sea cual sea la unidad).

### Compatibilidad con superficies no tocadas (PDF, biblioteca, sesión manual)

El campo `reps` (texto libre) sigue siendo la fuente de verdad para todo lo que no se toca
en esta tarea. Para un ejercicio en modo tiempo, `reps` (texto) se serializa como
`"30″-45″-60″"` — reutilizando la notación de segundos (″) que **ya existe** en el propio
código (`fmtRest` en `RoutineExportModal.tsx`) y que un trainer real ya usó a mano en
producción (`'20"-25"'` en la rutina de Gelmi). Así, PDF export, `RoutineLibrary.tsx` y los
flujos de sesión manual siguen mostrando algo correcto y legible sin ningún cambio de código
ahí, exactamente como pasó con el fallback de `target_reps` en la fase 1.

## UI — Armador (`TemplateForm.tsx`)

- Nuevo selector de modo por ejercicio, dentro de la fila expandida, **antes** de la sección
  de series/reps: dos botones tipo toggle "Reps" / "Tiempo" (mismo estilo visual que el
  selector de bloque A/B/C/D/E — pills). Default `"Reps"` para ejercicios nuevos
  (`emptyExFields`) y para ejercicios existentes sin `measure_type` (ya cubierto por el
  `DEFAULT 'reps'` de la migración).
- Si el modo es **Reps**: UI actual sin cambios (input "Reps" + `RepsChips`, validación 6–20,
  aviso de descalce contra `sets`).
- Si el modo es **Tiempo**: se reemplaza esa sección por un input rápido "Tiempo (seg)"
  (placeholder `"30-45-60"`) + una fila de chips equivalente a `RepsChips` pero para
  segundos (`TimeChips`, mismo componente/interacción, reutilizando `parseRepsText`/
  `formatTargetsToReps` que ya son genéricos por dentro pese al nombre — solo cambian los
  validadores de rango y las etiquetas). Mismo criterio de aviso de descalce
  (`target_seconds.length !== sets`) y mismo bloqueo de guardado.
- El resumen colapsado de la fila (`{sets}×{reps}`) muestra `{sets}×{seg}″` para
  ejercicios en modo tiempo (ej. `"3×30″"` en vez de `"3×15-12-10-8"`).
- `handleSubmit`: la validación de descalce/rango ya existente se bifurca según
  `measure_type` de cada ejercicio (reps vs. tiempo), mismo mensaje de error con el
  vocabulario correspondiente ("valores de reps" → "valores de tiempo").

## UI — Carga del alumno (`ExerciseLogger.tsx`)

- Para un ejercicio en modo tiempo: la etiqueta por serie dice **"Serie N · Objetivo: X
  segundos"** en vez de "... reps", prefilleada igual que hoy (prioridad: `actual_seconds[i]`
  guardado → `target_seconds[i]` → fallback legacy parseando el texto `reps` si
  `target_seconds` es `null` → default final).
- El input de "reps" de esa fila se reemplaza por un input de **segundos** (mismo estilo
  visual, mismo patrón de estado local que ya usa `weight`/`reps`).
- `toggleSetCheck`: en modo reps el gate no cambia (peso + reps obligatorios, como hoy). En
  **modo tiempo el peso pasa a ser opcional** — muchos isométricos son a peso corporal o con
  banda elástica, no tiene sentido forzar cargar "0". El gate en modo tiempo exige solo que
  el campo de segundos tenga un valor válido dentro del rango 3–60s (ver "Decisiones" #1); si
  el alumno además cargó peso, se guarda igual (`weight_kg`/`weight` sigue siendo un campo
  disponible, simplemente no bloquea el tilde si está vacío).
- El upsert a `exercise_logs` incluye `measure_type` (snapshot), y `target_seconds`/
  `actual_seconds` en vez de `target_reps`/`actual_reps` cuando el modo es tiempo.
- **Fuera de alcance explícito**: no hay cronómetro en vivo para cronometrar la plancha
  mientras se sostiene. El alumno carga el tiempo manualmente al terminar la serie, igual que
  hoy carga peso y reps — no se integra con el `TimerContext`/`useTimer` existente (ese sigue
  siendo solo para el descanso *entre* series).

## Decisiones (confirmadas por el usuario, no volver a preguntar)

1. **Rango de validación de segundos**: objetivo **5–60 segundos**, real **3–60 segundos**
   (confirmado por el entrenador/profe de educación física dueño del producto — no 5–300 como
   proponía el borrador inicial; los isométricos reales caen dentro de este rango más acotado).
   Mismo criterio que reps: el piso de "real" es más laxo que el de "objetivo" porque el
   alumno puede fallar el hold antes de tiempo.
2. **Peso opcional en modo tiempo**: a diferencia del modo reps (donde peso sigue siendo
   obligatorio, sin cambios), en modo tiempo el peso NO bloquea el tilde de la serie — muchos
   isométricos son a peso corporal o con banda elástica. No se fuerza cargar "0".
3. **Terminología**: "Reps" / "Tiempo" como labels del toggle, "Objetivo: X segundos" como
   texto del alumno — confirmado tal cual.
4. **Modo exclusivo por ejercicio**: confirmado, no combinable. `measure_type` es un valor
   único por ejercicio, no un flag adicional.

## Criterios de éxito (testing-qa al implementar)

- Migración `migration_v37.sql` aplicada sin errores, columnas nuevas nullable/con default,
  sin backfill.
- RLS: verificar con 2 usuarios de prueba que las columnas nuevas en `exercise_logs` siguen
  cubiertas por la policy ya arreglada en `migration_v36.sql` (no se asume, se prueba).
- En el armador: crear una rutina con un bloque (superserie) que mezcle un ejercicio en modo
  reps y otro en modo tiempo — confirmar que cada uno valida su propio rango/descalce de forma
  independiente, y que el guardado persiste `measure_type` + el par de columnas correcto para
  cada uno.
- En la carga del alumno: abrir esa sesión, confirmar que el ejercicio en modo tiempo muestra
  "Objetivo: X segundos" y pide segundos (no reps); que el gate bloquea tildar sin un tiempo
  válido (5–60 objetivo al definirlo, 3–60 al cargar real) pero **permite tildar sin peso**
  cargado (a diferencia del modo reps, donde peso sigue siendo obligatorio); y que
  `exercise_logs` guarda `target_seconds`/`actual_seconds` + `measure_type` correctamente (con
  un caso de tiempo real por debajo del objetivo, análogo al de reps).
- No-regresión: confirmar que un ejercicio en modo reps (el caso por defecto/existente) sigue
  funcionando exactamente igual que antes de esta migración — build/typecheck limpios,
  ninguna rutina vieja se rompe (`measure_type` default `'reps'` las cubre a todas).
- No-regresión explícita en superficies no tocadas: el ejercicio isométrico real de la
  rutina de Nicolás Gelmi (`'Puente isométrico ... reps=20"-25"'`) sigue mostrándose igual en
  PDF export y en la lista de rutinas sin tocar código ahí.
- **Glifo ″ real en PDF, con dato nuevo (no el de Gelmi)**: crear (o editar) un ejercicio en
  modo tiempo nuevo desde el armador, confirmar que `reps` (texto) queda serializado con el
  carácter **″ real (U+2033 DOUBLE PRIME)** — no la comilla ASCII `"` (U+0022) que tiene el
  dato viejo de Gelmi (`'20"-25"'`, escrito a mano por el trainer antes de que existiera este
  feature). Son dos caracteres Unicode distintos y no intercambiables para esta verificación:
  probar solo contra el dato de Gelmi no alcanza porque no ejercita el carácter que esta
  migración realmente va a generar. Después, exportar esa rutina a PDF y confirmar
  **visualmente** (no solo por texto extraído) que ″ se ve bien con la fuente Inter
  self-hosteada (`public/fonts/Inter-Regular.woff` / `Inter-Bold.woff`).
  ⚠️ Riesgo a verificar en la implementación, no asumir: el subset de Inter usado hoy viene
  de `@fontsource/inter` con el subset `latin` (ver fase de export a PDF) — ese subset puede
  no incluir el glifo U+2033 (pertenece al bloque Unicode "General Punctuation", no a
  Latin/Latin-1). Si falta, el PDF mostrará un tofu box (□) o nada en vez de ″. Si pasa,
  la solución es registrar un subset con más cobertura (`latin-ext` o el archivo completo de
  Inter) — no cambiar el carácter a `"` ASCII solo para evitar el problema, porque eso
  reintroduce la ambigüedad que esta fase busca resolver.

## Boundaries

- **Siempre**: mostrar el SQL completo de la migración antes de que se corra (mismo proceso
  que v33–v36); aplicar `security-rls-review` sobre las tablas tocadas; probar con usuarios
  descartables antes de dar por cerrado.
- **Preguntar primero**: cualquier cambio de alcance (tocar PDF export, sesión manual del
  trainer, o exercise_library) — no está pedido, no se hace sin confirmar.
- **Nunca**: reinterpretar `target_reps`/`actual_reps` como segundos (ver justificación de
  columnas separadas arriba); tocar el schema pensando en un modo combinado reps+tiempo no
  pedido.
