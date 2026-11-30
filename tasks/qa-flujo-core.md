# QA: Flujo core (rutina → asignación → alumno entrena → seguimiento)

**Contexto:** verificación previa al lanzamiento público de TrackFit Pro. El video de lanzamiento
va a prometer exactamente esto: "armá la rutina de tus alumnos y seguí su progreso". Este
recorrido es lo que el producto promete, así que tiene que funcionar de punta a punta sin
sorpresas, con un usuario que no es el desarrollador.

**Esto NO es una tarea de implementación.** Es una pasada de verificación: no se corrige nada
sobre la marcha salvo que sea trivial y evidente. Todo lo que falle se anota y se prioriza
después, para no mezclar diagnóstico con arreglos.

## Reglas de la prueba

Mismo estándar ya establecido en `exercise-library-admin-edit`:

- Cuentas **nuevas**, creadas para esta pasada, nunca `gerkann@gmail.com` ni datos reales.
- **Evidencia en base de datos, no solo en UI.** Un toast de éxito no prueba nada: releer la
  fila y confirmar el valor exacto.
- Nunca tocar registros reales de producción.
- Limpieza completa al terminar, verificada con consulta antes/después.
- Anotar **todo** lo que se sienta raro, no solo lo que rompa. Una pantalla confusa es un
  hallazgo válido acá: el usuario final no va a tener a nadie que le explique.

## Setup

1. Cuenta trainer **T** (nueva, registro normal por la UI — mismo camino que va a hacer un
   usuario real del video, sin atajos por script).
2. Cuenta alumno **E**, creada **desde la UI de T** con el alta directa (nombre + email +
   contraseña), no por invitación por mail.
3. Anotar cuánto tarda y cuántos pasos toma llegar hasta acá. Si un trainer real se pierde en
   este punto, no llega nunca al resto.

## Recorrido A — El trainer arma la rutina

Como **T**, crear una rutina desde cero con el armador:

- Al menos **3 días** de rutina (para ejercitar el ciclado de días).
- Al menos un ejercicio traído de la **biblioteca global** (que ya tenga `youtube_url`).
- Al menos un ejercicio **propio**, creado por T en el momento.
- Al menos un ejercicio en **modo tiempo** (`measure_type = 'time'`) y el resto en reps.
- Al menos un **superset** (dos ejercicios agrupados).
- Definir `target_reps` explícitos en al menos un ejercicio (rango 6–20).

**Verificar en base:** `session_templates`, `routine_days` y `template_exercises` guardan lo
que se cargó — en particular `target_reps`, `measure_type`, `target_seconds`, `superset_group`
y `library_exercise_id`.

## Recorrido B — Asignación

Asignar esa rutina a **E**, con:

- Fecha de inicio **hoy**.
- Días de entrenamiento que **no** coincidan en cantidad con los días de la rutina (ej.: rutina
  de 3 días, entrena 4 veces por semana) — así se prueba el ciclado real.
- Varias semanas (4+), con **deload** cada 3 semanas.

**Verificar en base:**

- Se crearon las filas en `sessions` con las fechas correctas.
- **⚠️ Zona horaria:** `buildSessionSlots` calcula fechas en UTC y Argentina es UTC−3.
  Confirmar que ninguna sesión quedó corrida un día. Probar puntualmente con una asignación que
  empiece un **domingo** y otra un **lunes** — es donde suele romperse.
- El ciclado de `routine_day_number` es correcto y no se saltea ni repite días.
- Las semanas de deload son las esperadas (y que `deloadEveryWeeks = 1` no marque todas).
- Se crearon las filas de `exercises` por sesión, y **`youtube_url` viajó del template a la
  sesión** (si no viaja, el alumno no ve el video y se pierde el diferencial).

## Recorrido C — El alumno entrena

Cerrar sesión de T y entrar como **E** (⚠️ en el mismo navegador las tabs comparten cookies:
login secuencial, no dos tabs en paralelo — falsa alarma ya documentada).

- ¿Ve su sesión del día sin tener que buscarla? ¿Se entiende qué tiene que hacer hoy?
- Abrir el video de YouTube de un ejercicio desde la pantalla de carga. **Confirmar que se ve
  embebido y reproduce.**
- Cargar una sesión **completa**: todas las series de todos los ejercicios, con peso y reps
  reales, incluido el ejercicio en modo tiempo y el superset.
- Probar cargar una serie **por debajo** del objetivo (ej. objetivo 10, hace 7) y confirmar que
  lo acepta (rango real 4–20).
- Completar la sesión.

**Verificar en base:** `exercise_logs` tiene **una fila por serie** con `actual_reps` /
`actual_seconds` y peso correctos, `target_reps` snapshot guardado, y `measure_type` coherente
(el par no usado en `NULL`).

### ⚠️ Punto crítico a medir acá

`on_exercise_log_insert` dispara **una vez por serie**. Al terminar la carga completa:

- Contar las filas generadas en `notifications` para T.
- Contar cuántas **push** se enviaron.

Si son ~20 notificaciones por una sola sesión, **es un bloqueante para el lanzamiento** — hay
que agrupar por sesión antes de publicar el video. Reportar el número exacto.

## Recorrido D — El trainer hace el seguimiento

Volver a **T** (login secuencial) y recorrer, anotando qué se ve y qué no:

- Ficha del alumno: ¿se ve que entrenó hoy? ¿Con qué cargas?
- Calendario: ¿aparece la sesión completada distinta de las pendientes?
- Progreso / historial: ¿se ve la trayectoria de cargas del ejercicio?
- Carga semanal / mensual: ¿los números cierran con lo que E cargó realmente?
- Estadísticas: ¿tienen sentido con una sola sesión cargada, o se rompen / muestran vacío feo?

**Verificar:** que los números que muestra la UI coincidan con la suma real de `exercise_logs`,
no solo que "se vea algo".

## Recorrido E — Segunda sesión (progresión)

Repetir una segunda sesión como E, con **más peso** que la primera, y confirmar como T que la
progresión se refleja donde corresponda (tabla de cargas, gráficos, comparación con la sesión
anterior). Un solo dato no muestra progreso; el valor del producto aparece con el segundo.

## Qué reportar

Por cada recorrido:

1. **Funciona / no funciona** (con evidencia de base donde aplique).
2. **Fricción**: pasos de más, pantallas confusas, cosas que hubo que adivinar.
3. **Vacíos feos**: pantallas que quedan raras con pocos datos (es exactamente lo que va a ver
   un usuario nuevo).

Clasificar cada hallazgo en: **bloqueante para el video** / **importante pero puede esperar** /
**cosmético**.

## Limpieza

Borrar cuentas T y E, su rutina, asignación, sesiones, ejercicios y logs. Confirmar con consulta
que no quedó nada. Los ejercicios que T haya creado en la biblioteca también se borran (son
privados de T, pero igual se limpian).

## Nota final

Este QA cubre lo **funcional**. No cubre lo que solo detecta una persona real que nunca vio la
app: qué no entiende, dónde se traba, qué esperaba encontrar y no encontró. Eso se prueba
aparte, con un entrenador de verdad, antes de publicar el video.
