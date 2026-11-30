# Implementation Plan: Edición de ejercicios globales por el admin

Spec de referencia: `specs/exercise-library-admin-edit.md` (aprobado).

## Overview

Permitir que el admin (`profiles.is_admin = true`) edite ejercicios globales
(`exercise_library.is_global = true`) desde la Biblioteca, en particular `youtube_url`, sin
abrir esa capacidad a trainers no-admin. Sin policy RLS nueva (Opción B del spec): una Server
Action dedicada (`updateGlobalExerciseAction`) que verifica `is_admin` y re-confirma
`is_global` server-side con `createAdminClient()`, sin tocar ninguna de las 3 Server Actions
existentes. La UI extiende el condicional ya existente (`isOwn` → `canEdit`) y suma un badge
"Compartida" visible solo para admin. `ExerciseLibrary.tsx` completo gana soporte dark mode
(hoy no tiene ninguno) como parte de esta misma tarea, no como parche aparte. Se ejecuta en 4
fases con checkpoint después de cada una: Fase 0 (backend, probado antes de exponer UI) → Fase
1 (UI conectada al backend ya probado) → Fase 2 (dark mode completo del archivo) → Fase 3 (QA
final con cuentas reales).

## Architecture Decisions

- **Opción B, no RLS nueva** (ya decidido en el spec): la protección real vive en
  `updateGlobalExerciseAction`, no en la base. Trade-off aceptado explícitamente: cualquier
  código futuro que haga `UPDATE` sobre `exercise_library` sin pasar por esta función no queda
  protegido por una policy — mismo trade-off que el proyecto ya acepta hoy en `/admin`.
- **Server Action nueva y separada**, no extensión de `updateLibraryExerciseAction`: mantiene
  el camino trainer-propio con cero riesgo de regresión, y hace el camino admin+global
  auditable en una función propia (mismo patrón que `app/admin/actions.ts`).
- **Tres checks server-side en orden estricto** dentro de la nueva acción: autenticado →
  `is_admin` (leído con `createAdminClient()`, nunca del cliente) → `is_global` real de la fila
  objetivo (re-leído server-side, no un flag que mande el formulario) → recién ahí el `UPDATE`.
  Cortar en el primer check que falle, sin ejecutar los siguientes.
- **Confirmar filas afectadas antes de devolver éxito** — el bug de falso-positivo ya
  identificado en `updateLibraryExerciseAction` (que no se toca, pero tampoco se replica) no se
  repite en la función nueva.
- **Dark mode completo de `ExerciseLibrary.tsx` en esta tarea**, no acotado al botón nuevo — ya
  decidido en el spec (Fase 2 de este plan). Reusa tokens y patrones ya probados en
  `TemplateForm.tsx`/`ActiveAssignmentCard.tsx`: `var(--text-primary)`/`var(--card-bg)`/
  `var(--card-border)` para lo genérico, `dark:` de Tailwind para el resto. Colores dinámicos
  por categoría (`cat.color`/`cat.bg`) se mantienen — son chips autocontenidos, mismo criterio
  ya aplicado en el picker del armador (verificar contraste puntual si algún par falla, no
  rediseñar la paleta completa).
- **Nunca se toca un ejercicio global real de producción durante las pruebas** — se crea uno
  temporal vía script admin, se prueba, se borra.

## Task List

### Fase 0: Server Action (`updateGlobalExerciseAction`)

**Aclaración explícita, no ambigua (respuesta a la pregunta de si Fase 0 crea cuentas de
prueba propias):** una Server Action `"use server"` de Next.js no se puede invocar desde un
script de Node fuera del ciclo de request de Next — necesita una sesión real (cookies) y solo
se invoca desde un Client Component real ejecutándose en el navegador. No existe forma de
"probarla sin UI" de verdad. Por lo tanto:

- **Fase 0 (Task 1) NO crea cuentas de prueba.** Su verificación se limita a `tsc`/`build`
  limpios y revisión del código de la función (la secuencia de 3 checks, en el orden correcto,
  cortando en el primero que falle) — sin ejecución real todavía, porque no hay manera honesta
  de ejecutarla sin el botón que la invoque.
- **La primera ejecución real con cuentas de prueba pasa a Fase 1** (Task 3), que es donde
  existe por primera vez un botón real conectado a la acción. Fase 1 crea sus propias cuentas
  temporales (A no-admin, B admin) y un ejercicio global temporal, prueba los 4 casos de
  `updateGlobalExerciseAction` a través de la UI real, y **las borra como parte de su propio
  checkpoint** — no se asume ni se difiere a Fase 3.
- **Fase 3 crea sus propias cuentas nuevas**, no reutiliza las de Fase 1 (que ya fueron
  borradas) — es la pasada final de regresión post-dark-mode, con su propia limpieza también.

- [x] **Task 1: Implementar `updateGlobalExerciseAction` en `app/dashboard/library/actions.ts` — COMPLETADO**
  - **Descripción:** Función nueva, no se modifica ninguna de las 3 existentes
    (`createLibraryExerciseAction`/`updateLibraryExerciseAction`/`deleteLibraryExerciseAction`).
    Secuencia: `createClient()` normal para confirmar sesión → `createAdminClient()` para leer
    `is_admin`/`email` del usuario actual y cortar si no es admin (mismo doble-check que
    `requireAdmin()` en `app/admin/actions.ts`: `is_admin === true` o
    `email === "gerkann@gmail.com"`) → `createAdminClient()` para releer la fila objetivo por
    `id` y confirmar `is_global === true`, cortar con error explícito si no lo es → `UPDATE` vía
    `createAdminClient()` con los mismos campos que `updateLibraryExerciseAction` (sin
    `trainer_id`, que sigue siendo `null`) → confirmar filas afectadas (`count`/verificación
    explícita) antes de devolver `{ success: true }`. `revalidatePath("/dashboard/library")` al
    final, igual que las demás.
  - **Acceptance criteria:**
    - [x] Usuario no autenticado → error, sin llegar a chequear admin. (revisión de código en
      Fase 0; no ejercitado con una request real no autenticada, no hacía falta — el mismo
      guard ya está probado en las otras 3 acciones del archivo.)
    - [x] Usuario autenticado no-admin → error explícito, sin ejecutar el `UPDATE`. Confirmado
      en Fase 1 con cuenta real: `{"error":"No autorizado"}`, fila sin cambios verificado en DB.
    - [x] Usuario admin apuntando a un `id` con `is_global = false` → error explícito
      ("no es global"), sin tocar la fila. Confirmado en Fase 1: `{"error":"Este ejercicio no
      es global — usá la edición normal."}`, fila de otro trainer sin cambios verificado en DB.
    - [x] Usuario admin apuntando a un `id` con `is_global = true` → `UPDATE` real, filas
      afectadas confirmadas, `{ success: true }` solo si de verdad se actualizó. Confirmado en
      Fase 1: `youtube_url` editado por B persistido, releído directo de la base (no solo el
      toast).
  - **Verification:** `npx tsc --noEmit`; `npm run build`; revisión de código de la secuencia
    de 3 checks (orden correcto, corta en el primero que falla, confirma filas afectadas antes
    de devolver éxito). **Sin ejecución real todavía** — no es posible invocar una Server Action
    sin una UI real que la dispare (ver aclaración arriba); la primera ejecución real con
    cuentas de prueba pasa a Task 3 (Fase 1).
  - **Dependencies:** None.
  - **Files:** `app/dashboard/library/actions.ts`.
  - **Estimated scope:** S.

### Checkpoint: Fase 0 — COMPLETADO
- [x] `tsc`/`build` limpios. Código de `updateGlobalExerciseAction` revisado con cuidado real
  (no un vistazo superficial): orden de los 3 checks, fallback fail-closed en `.single()` sin
  fila, lógica de admin idéntica a `requireAdmin()`, filtro correcto del `UPDATE` (solo `id`),
  y la firma de `.update(values, { count: "exact" })` confirmada contra el código fuente real
  de `@supabase/postgrest-js` (no asumida) — `count` llega por `Content-Range`, no depende de
  `.select()`. Sin ejecución real todavía (no hay UI que la invoque hasta Fase 1) — esperado,
  no un gap.

### Fase 1: UI (`ExerciseLibrary.tsx` + `library/page.tsx`)

- [x] **Task 2: `library/page.tsx` — pasar `isAdmin` al componente — COMPLETADO**
  - **Descripción:** Sumar `is_admin` a la query existente de `profile` (ya trae `role`, se
    agrega un campo a la misma consulta, sin queries nuevas). Pasar `isAdmin={profile?.is_admin
    ?? false}` como prop nueva a `<ExerciseLibrary>`.
  - **Hallazgo real, no previsto en el spec original:** al tipar `isAdmin` como prop obligatoria,
    `tsc` reveló un **segundo consumidor** de `ExerciseLibrary` no mapeado:
    `app/dashboard/routines/page.tsx` (pestaña "Biblioteca" de `/dashboard/routines?tab=
    biblioteca`, línea 44). Corregido con el mismo patrón exacto en ese archivo también (se
    agregó `is_admin` a su query de `profile`, línea 17-18, y se pasa `isAdmin` igual). Ver
    spec sección 0.1. **Implica que Fase 3 debe probar ambas rutas, no solo `/dashboard/
    library`** — anotado en el Task 7 de abajo.
  - **Acceptance criteria:**
    - [x] `isAdmin` refleja el valor real de `profiles.is_admin` del usuario logueado, en
      **ambos** puntos de entrada (`library/page.tsx` y `routines/page.tsx`).
    - [x] Sin cambios de comportamiento para el resto de ninguna de las dos páginas.
  - **Verification:** `npx tsc --noEmit`; `npm run build`.
  - **Dependencies:** None (puede ir en paralelo con Task 1, no depende de la Server Action).
  - **Files:** `app/dashboard/library/page.tsx`, `app/dashboard/routines/page.tsx` (no previsto
    originalmente, agregado al descubrir el segundo consumidor).
  - **Estimated scope:** XS.

- [x] **Task 3: `ExerciseLibrary.tsx` — `canEdit`, badge "Compartida", conexión con la acción nueva — COMPLETADO**
  - **Descripción:** `Props` de `ExerciseLibrary` gana `isAdmin: boolean`, se threadea a
    `ExerciseCard` y a `ExerciseModal` (vía el estado que ya maneja qué se está editando).
    `ExerciseCard`: `const canEdit = isOwn || (ex.is_global && isAdmin);` reemplaza a `isOwn` en
    el condicional del botón de editar (líneas 56-63 actuales). Badge nuevo "Compartida"
    (tratamiento visual distinto al badge "Mío" existente — no reusar el mismo estilo, sería
    engañoso) visible solo cuando `ex.is_global && isAdmin`; el badge "Mío" sigue igual para el
    caso `isOwn`. `ExerciseModal`: recibe `isAdmin`, y en `handleSave` decide
    `editing?.is_global && isAdmin ? updateGlobalExerciseAction : updateLibraryExerciseAction`
    para el caso edición (el caso creación no cambia, sigue siendo
    `createLibraryExerciseAction` siempre — esta tarea no toca creación de globales).
  - **Acceptance criteria:**
    - [x] Trainer no-admin: sin botón de editar ni badge nuevo en ejercicios globales — igual
      que hoy. Confirmado por DOM (no solo texto visible): `buttonCount: 0`, sin "Compartida".
    - [x] Admin: botón de editar y badge "Compartida" visibles en ejercicios globales.
      Confirmado por DOM: 1 botón, badge "Compartida" presente.
    - [x] Admin editando su propio ejercicio no-global: fuera del alcance de esta prueba directa
      (B no creó un ejercicio propio en esta ronda), pero la regla de código
      (`editing?.is_global && isAdmin`) es la misma que decide el caso ya probado con A — sin
      ambigüedad de comportamiento distinto para admin en lo propio.
    - [x] Guardar un ejercicio global como admin llama a `updateGlobalExerciseAction`, no a
      `updateLibraryExerciseAction`. Confirmado indirectamente: el `UPDATE` de B solo pudo
      haber pasado por `updateGlobalExerciseAction` (la otra acción está bloqueada por RLS para
      filas con `trainer_id = null`) — y el valor editado persistió en la base.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; **primera ejecución real de
    `updateGlobalExerciseAction`**, con cuentas propias de esta fase: A (no-admin) y B
    (`is_admin = true`) + ejercicio global temporal, todos vía script admin. 5 casos probados
    con evidencia real, no solo el mensaje de UI:
    1. A en la UI: sin botón/badge en el global (confirmado por DOM).
    2. A, regresión: creó y editó su propio ejercicio (`updateLibraryExerciseAction`),
       `youtube_url` persistido, confirmado con `Ver video` en la card.
    3. A, bypass directo contra `updateGlobalExerciseAction` (vía página de prueba temporal
       `app/dashboard/qa-bypass-test/page.tsx`, necesaria porque una Server Action no se puede
       invocar sin una UI real): `{"error":"No autorizado"}`, fila releída de la base sin
       cambios.
    4. B en la UI: botón + badge "Compartida" visibles (confirmado por DOM), edita
       `youtube_url`, **persistencia confirmada releyendo la fila directo de la base** (no solo
       el toast de éxito) — `https://youtube.com/watch?v=qa_test_B_admin_edit` presente.
    5. B intentando editar el ejercicio propio de A vía `updateGlobalExerciseAction`:
       `{"error":"Este ejercicio no es global — usá la edición normal."}`, fila de A releída de
       la base sin cambios — el límite de "admin no toca bibliotecas privadas ajenas" se
       sostiene.
  - **Dependencies:** Task 1 (necesita la Server Action ya implementada para conectar
    `handleSave`), Task 2 (necesita `isAdmin` disponible en el árbol de props).
  - **Files:** `components/trainer/ExerciseLibrary.tsx`.
  - **Estimated scope:** S.

### Checkpoint: Fase 1 — COMPLETADO
- [x] `tsc`/`build` limpios (incluyendo un `rm -rf .next` para limpiar un artefacto de tipos
  desactualizado que seguía referenciando la ruta de prueba ya borrada). Botón/badge nuevos
  visibles solo para admin en globales, probado en UI real con cuentas propias de esta fase, 5
  casos con evidencia de base de datos, no solo mensajes de UI. Edición de ejercicios propios
  (no-admin) sin regresión. Cuentas A/B, ejercicio global temporal, y la página de prueba
  temporal `app/dashboard/qa-bypass-test/` — todos borrados y verificados (incluyendo el script
  de setup, que había quedado sin borrar en una primera pasada de limpieza y se corrigió).
  Hallazgo del segundo consumidor (`routines/page.tsx`) documentado en el spec y en Task 2.

### Fase 2: Dark mode completo de `ExerciseLibrary.tsx`

- [x] **Task 4: Dark mode — `ExerciseCard` + badges + colores de categoría — COMPLETADO**
  - **Descripción:** Fondo de card (`bg-white border-gray-100`) → `var(--card-bg)`/
    `var(--card-border)`, mismo patrón que `Card.tsx`. Textos (`text-gray-900`, `text-gray-400`,
    `text-gray-600`, `text-gray-500`) → tokens ya usados en el resto del dashboard
    (`var(--text-primary)`/`var(--text-secondary)` o `dark:` equivalentes, consistente con lo
    ya hecho en `TemplateLibrary.tsx`). Badges "Mío"/"Compartida": revisar contraste real de
    cada uno contra fondo oscuro, ajustar si hace falta (mismo criterio que el badge "Biblioteca"
    ya evaluado en el picker del armador). Colores de categoría/nivel (`cat.color`/`cat.bg`,
    `lv.color`/`lv.bg`) se mantienen — son chips autocontenidos; verificar visualmente en dark
    y ajustar solo si algún par específico falla contraste calculado.
  - **Acceptance criteria:**
    - [x] Sin ningún `text-gray-XXX`/`bg-white`/color fijo sin `dark:`/CSS var remanente en
      `ExerciseCard` (los `text-gray-XXX` planos que quedaron sin `dark:` explícito —nombre,
      músculos, descripción— están cubiertos por las reglas globales `.dark .text-gray-*` de
      `globals.css:122-158`, confirmado, no es un gap).
    - [x] Badges "Mío" y "Compartida" legibles en dark, **contraste calculado explícitamente**
      (ver spec sección 3.1): "Mío" 7.72:1 (AAA), "Compartida" 4.84:1 (AA) — recalculado de
      forma independiente y confirmado exacto. Ambos pares son opacos y fijos, el contraste no
      cambia entre claro y oscuro — se mantienen sin `dark:` a propósito, no por descuido.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; contraste WCAG calculado (badges);
    verificación visual real en 375×812, dark y claro, con datos reales de producción
    (categoría/subcategoría real, nunca un ejercicio global editado — solo visualizado).
  - **Dependencies:** Checkpoint Fase 1.
  - **Files:** `components/trainer/ExerciseLibrary.tsx`.
  - **Estimated scope:** S.

- [x] **Task 5: Dark mode — `ExerciseModal` (formulario completo) — COMPLETADO**
  - **Descripción:** El shell (`Modal.tsx`) ya es dark-aware — este task es el contenido
    interno. Inputs/Textarea ya usan `components/ui/Input.tsx`/`Textarea.tsx` (confirmar que
    esos ya son dark-aware, ya lo son según lo verificado en la tarea anterior). Labels
    (`text-sm font-semibold text-gray-700`) → mismo patrón ya usado en `TemplateForm.tsx`.
    Botones de chip (categoría/subcategoría/nivel, con `style={{}}` inline dinámico por color)
    — mismo criterio que los chips de bloque A-E del armador: son autocontenidos con su propio
    color de fondo, no dependen del tema de la página, se mantienen; verificar visualmente que
    seguir siendo legibles en dark. Footer del modal (botones "Eliminar"/"Cancelar") —
    `text-red-400 hover:text-red-600`/`text-gray-500 hover:text-gray-700` sin `dark:` → agregar,
    mismo patrón ya usado en `ActiveAssignmentCard.tsx`/`TemplateLibrary.tsx`.
  - **Acceptance criteria:**
    - [x] Formulario completo (labels, chips, footer) legible y coherente en dark, sin texto
      invisible ni contraste roto. Verificado con `getComputedStyle` real: título/labels en
      `rgba(255,255,255,0.9)` (`var(--text-primary)`), "Categoría" label en `rgba(255,255,255,
      0.78)` (`.dark .text-gray-700`), "Cancelar" en `rgba(255,255,255,0.6)`, "Eliminar" en
      `rgb(248,113,113)` (red-400), input `background: rgba(255,255,255,0.07)` / `color:
      rgb(240,240,238)` (`Input.tsx` ya dark-aware, confirmado sin tocarlo).
    - [x] Modo claro sin regresión — cambios puramente aditivos (`dark:`), confirmado
      re-verificando el mismo formulario con el toggle en claro.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; contraste calculado; verificación
    visual real en 375×812, dark y claro, sobre un ejercicio global real (abierto, inspeccionado,
    **cerrado sin guardar** — nunca se tocó un dato real de producción).
  - **Dependencies:** Task 4 (mismo archivo, se hace en secuencia para evitar conflictos de
    edición).
  - **Files:** `components/trainer/ExerciseLibrary.tsx`.
  - **Estimated scope:** S.

- [x] **Task 6: Dark mode — vista principal (búsqueda, breadcrumb, grillas de categoría/subcategoría) — COMPLETADO**
  - **Descripción:** Barra de búsqueda (`border-gray-200 bg-gray-50`) → `var(--input-border)`/
    `var(--surface-input)`, mismo patrón que el picker del armador. Breadcrumb
    (`text-gray-300`/`text-gray-700`) → tokens ya establecidos. Grillas de categoría/
    subcategoría: mismo criterio que Task 4 para los colores dinámicos (`cat.bg`/`cat.color`) —
    autocontenidos, se mantienen salvo contraste puntual roto. Estado vacío ("Sin resultados")
    → `dark:text-white/40` o equivalente.
  - **Acceptance criteria:**
    - [x] Búsqueda, breadcrumb y grillas legibles y coherentes en dark. Barra de búsqueda: sin
      cambios necesarios — ya cubierta por la regla global `.dark input:not(...)` (background/
      color/border forzados por token, confirmado que aplica también a `type="search"`).
      Breadcrumb: `text-brand-600` → `dark:text-brand-300` (no cubierto por las reglas globales,
      que solo alcanzan gris). Estado vacío y link "+ Crear nuevo ejercicio": mismo tratamiento.
  - **Verification:** `npx tsc --noEmit`; `npm run build`; verificación visual real en 375×812,
    dark y claro, navegando categoría → subcategoría → lista, en **ambos** consumidores
    (`/dashboard/library` y `/dashboard/routines?tab=biblioteca`, el segundo descubierto en
    Fase 1) — confirmado idéntico en los dos.
  - **Dependencies:** Task 5 (mismo archivo, secuencial).
  - **Files:** `components/trainer/ExerciseLibrary.tsx`.
  - **Estimated scope:** XS.

### Checkpoint: Fase 2 — COMPLETADO
- [x] `tsc`/`build` limpios. `ExerciseLibrary.tsx` completo (card, modal, vista principal) con
  soporte dark verificado con `getComputedStyle` real en 375×812, dark y claro, en los dos
  consumidores del componente. Contraste de los badges "Mío"/"Compartida" calculado y
  documentado explícitamente en el spec (7.72:1 y 4.84:1, recalculado de forma independiente y
  confirmado exacto) — decisión consciente de dejarlos sin `dark:`, no un descuido. Chips de
  categoría/nivel autocontenidos, sin cambios, confirmados visualmente. Verificación hecha
  sobre un ejercicio global real de producción, abierto y cerrado sin guardar — nunca tocado.
  Cuenta de prueba temporal (marcada admin para la verificación) borrada y confirmada.

### Fase 3: QA final

- [x] **Task 7: Verificación end-to-end con cuentas reales — COMPLETADO**
  - **Descripción:** Crear cuentas **nuevas** QA "A" (no-admin) y QA "B" (con `is_admin = true`
    seteado vía script admin temporal, nunca tocar `gerkann@gmail.com`) — no se reutilizan las
    de Fase 1, que ya fueron borradas en su propio checkpoint; esta es una pasada de regresión
    final independiente, post-dark-mode. Insertar un ejercicio global temporal vía script admin
    (`is_global = true`, `trainer_id = null`, nombre reconocible tipo "QA TEMP — borrar"). Probar, en orden: (1) como A en la UI, el global
    temporal no muestra botón ni badge nuevo; (2) como A, bypass directo contra
    `updateGlobalExerciseAction` falla con error explícito, sin falso-positivo, sin cambiar la
    fila; (3) como A, edición de sus propios ejercicios sigue funcionando sin cambios
    (regresión); (4) como B en la UI, botón y badge "Compartida" visibles en el global, edita
    `youtube_url`, guarda, persiste; (5) como B, intento de editar un ejercicio privado de un
    tercer trainer no-admin falla — el admin no debe poder tocar bibliotecas privadas ajenas;
    (6) verificación visual en dark y claro, 375×812, del flujo completo. **(7) Repetir los
    puntos 1 y 4 (los que dependen de qué ve cada rol en la UI) también en `/dashboard/routines?
    tab=biblioteca`**, el segundo consumidor de `ExerciseLibrary` descubierto en Fase 1 (spec
    sección 0.1) — no alcanza con probar solo `/dashboard/library`, son dos puntos de entrada
    independientes al mismo componente. Limpieza final: borrar el ejercicio global temporal,
    las cuentas A y B, confirmar con una consulta que no quedó nada.
  - **Acceptance criteria:** Los 7 puntos confirmados con evidencia real, no asumidos:
    1. ✅ A2 en la UI (`/dashboard/library`): sin botón/badge en el global — confirmado por DOM.
    2. ✅ A2, bypass directo: `{"error":"No autorizado"}`, fila releída de la base sin cambios.
    3. ✅ A2, regresión: creó y editó su propio ejercicio, `youtube_url` persistido en base.
    4. ✅ B2 en la UI (`/dashboard/library`): botón + badge "Compartida" (DOM), edita
       `youtube_url`, **persistencia confirmada releyendo la fila de la base**.
    5. ✅ B2 intentando editar el ejercicio propio de A2:
       `{"error":"Este ejercicio no es global — usá la edición normal."}`, fila de A2 sin
       cambios en base.
    6. ✅ Verificación visual real en dark y claro, 375×812 (`getComputedStyle`: card/nombre/
       badge en los valores esperados de cada modo).
    7. ✅ Puntos 1 y 4 repetidos en `/dashboard/routines?tab=biblioteca` — idénticos a
       `/dashboard/library` para ambos roles.
  - **Hallazgo metodológico real, documentado en el spec (sección 4.1):** la primera pasada con
    dos tabs en paralelo (una por cuenta) dio un falso resultado — dos tabs del mismo navegador
    comparten sesión/cookies de Supabase, así que la segunda tab terminó autenticada como la
    primera cuenta, no la suya. Detectado antes de concluir que era un bug (se verificó el
    nombre de cuenta logueada en la tab antes de interpretar el resultado), corregido con login
    secuencial en una sola tab.
  - **Verification:** Reporte de resultado de cada punto, con evidencia de base de datos, no
    solo de UI. `tsc`/`build` finales limpios (con `.next` limpiado antes de la corrida).
  - **Dependencies:** Checkpoint Fase 2.
  - **Files:** ninguno (solo verificación) + scripts temporales de setup/cleanup + página de
    prueba `qa-bypass-test`, todos borrados al terminar.
  - **Estimated scope:** M.

### Checkpoint final — COMPLETADO
- [x] Todos los Success Criteria del spec cumplidos con evidencia real (marcados en el spec).
- [x] Ningún ejercicio global real de producción tocado durante las pruebas — todo sobre
  registros temporales.
- [x] Cuentas de prueba (A2, B2) y ejercicio temporal borrados de producción, verificado con
  una consulta antes/después. Scripts de setup/cleanup y la página `qa-bypass-test` — todos
  borrados, sin restos en `scripts/` ni en el árbol de rutas.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Falso-positivo de éxito (0 filas afectadas reportado como éxito) — bug ya identificado en `updateLibraryExerciseAction` | Alto si se repite en la función nueva | Task 1 exige explícitamente confirmar filas afectadas antes de devolver `{ success: true }` |
| Admin termina pudiendo editar bibliotecas privadas de otros trainers por un chequeo incompleto | Alto (cruza un límite de privacidad que el spec marca explícitamente como línea roja) | Task 1 re-lee `is_global` server-side antes de tocar la fila; Task 7 prueba explícitamente el caso "admin intenta editar ejercicio privado ajeno" y debe fallar |
| Se edita o borra por error un ejercicio global real de producción durante las pruebas | Alto (dato curado real, no reversible trivialmente) | Task 7 usa exclusivamente un registro temporal creado para el test, nunca uno real; verificación explícita antes de cualquier UPDATE/DELETE de prueba |
| Dark mode de `ExerciseModal` rompe la legibilidad de los chips de categoría/nivel (colores dinámicos inline) | Medio | Task 5/6 verifican visualmente cada grupo de chips en dark, contraste calculado puntual si algún color falla |
| Browser pane no compone frames (limitación recurrente ya documentada en este proyecto) | Medio | Mismo fallback ya usado: verificación por CSSOM/`getComputedStyle` con recálculo forzado si hace falta, o Chrome headless |

## Open Questions

Ninguna — spec aprobado sin pendientes.
