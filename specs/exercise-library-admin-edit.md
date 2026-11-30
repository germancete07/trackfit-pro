# Spec: Edición de ejercicios globales por el admin

## Estado
✅ Aprobado — Opción B (Server Action + `createAdminClient()`, sin policy RLS nueva), badge
"Compartida", y alcance completo de dark mode en `ExerciseLibrary.tsx`, todos confirmados.
Pasando a fase de Plan.

## Objetivo

Hoy `exercise_library` tiene dos tipos de fila: propias del trainer (`is_global = false`,
`trainer_id = auth.uid()`) y globales (`is_global = true`, `trainer_id = null`, compartidas por
todos los entrenadores). Solo las propias son editables desde la UI — las globales no tienen
ninguna acción de edición, ni en el frontend ni habilitada en la base.

El admin (`profiles.is_admin = true`, hoy solo `gerkann@gmail.com`) necesita poder editar
ejercicios globales directamente, en particular corregir/agregar `youtube_url` — la biblioteca
curada con videos es un diferencial de venta real (confirmado en auditoría de competencia:
ningún competidor local lo resuelve bien). El resto de los entrenadores (no admin) debe seguir
sin poder editar los globales, exactamente como hoy.

**Éxito se ve así:** el admin abre un ejercicio global en la Biblioteca, ve un botón de editar
que hoy no existe para ese caso, corrige el link de YouTube, guarda, y el cambio es visible
para todos los entrenadores (porque el ejercicio es compartido). Un trainer no-admin nunca ve
ese botón en un ejercicio global, y aunque intente forzar la edición saltándose la UI (llamada
directa a la Server Action o al UPDATE de Supabase), la operación falla — verificado con
usuarios reales, no asumido.

## Contexto técnico (verificado en código, no asumido)

### Schema de `exercise_library`

Definida progresivamente en `migration_v7/v21/v22/v23.sql`. Columnas relevantes: `id`,
`trainer_id uuid NULL` (nullable desde v21 — `null` = global), `name`, `name_en`, `category`,
`subcategory`, `muscle_group`, `muscle_primary`, `muscle_secondary`, `equipment`, `level`,
`youtube_url`, `image_url`, `description`, `is_global boolean NOT NULL DEFAULT false`,
`created_at`. `UNIQUE(name, trainer_id)`.

### RLS vigente hoy (`migration_v29.sql:40-49`)

```sql
-- Todos los usuarios autenticados pueden LEER los globales
CREATE POLICY "exercise_library_read_global"
  ON public.exercise_library FOR SELECT
  USING (is_global = true AND auth.uid() IS NOT NULL);

-- El trainer puede hacer TODO con sus propios ejercicios
CREATE POLICY "exercise_library_trainer_all"
  ON public.exercise_library FOR ALL
  USING (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid());
```

(Nota: la policy `"Allow reading global exercises"` de `migration_v21.sql:40-44` nunca fue
dropeada por nombre — es redundante con `exercise_library_read_global` pero no conflictiva, no
requiere acción en esta tarea.)

**No existe ninguna policy de UPDATE/INSERT/DELETE para `is_global = true`.** Hoy, si alguien
—admin o no— intenta un `UPDATE` vía cliente normal sobre una fila con `trainer_id = null`, la
única policy `FOR ALL` (`exercise_library_trainer_all`) lo bloquea: `WITH CHECK (trainer_id =
auth.uid())` nunca es verdadero para una fila sin trainer. Supabase no devuelve error en este
caso — el `UPDATE` simplemente afecta 0 filas. **Esto es peligroso si no se maneja
explícitamente**: la Server Action actual (`updateLibraryExerciseAction`,
`app/dashboard/library/actions.ts:44-66`) no distingue "0 filas porque no había permiso" de "0
filas porque no existía el id" — devuelve `{ success: true }` en ambos casos. Un falso positivo
de éxito es exactamente el tipo de bug que ya encontramos y corregimos en la tarea del armador
(la migración v38 con el default de tema) — acá aplica el mismo estándar: nunca asumir éxito
sin confirmar filas afectadas.

### `profiles.is_admin` y el patrón de admin ya establecido en el proyecto

Existe desde `migration_v11.sql`, `boolean default false`, marcado `TRUE` solo para
`gerkann@gmail.com` (hardcodeado en esa migración). Ya está en `lib/types.ts:30`
(`is_admin: boolean | null`).

**Hallazgo crítico de `migration_v13.sql`** (comentario textual, líneas 1-4): una policy previa
de `profiles` (`profiles_select`) tenía un subquery `is_admin` sobre la propia tabla `profiles`
dentro de una policy **de la misma tabla `profiles`** — eso causó recursión infinita real en
producción, y se removió deliberadamente. El comentario de esa migración es explícito: *"Admin
access is handled at application level via service_role key (bypasses RLS)"*. Desde entonces,
**ninguna policy activa en el proyecto usa `is_admin`** — todo el control de admin vive en
`app/admin/actions.ts` (`requireAdmin()`, líneas 9-26), que lee `is_admin` con
`createAdminClient()` (service role, bypassa RLS por completo) y aplica un doble-check con el
email hardcodeado como fallback.

**Análisis de si el mismo riesgo de recursión aplica acá:** no de la misma forma. La recursión
de v13 era una policy de `profiles` haciendo un subquery sobre `profiles` — self-reference
directa dentro de la misma tabla que se está evaluando. Una policy nueva en `exercise_library`
que haga `EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)` consulta
una tabla **distinta** (`profiles`), y la policy de `profiles` que se dispararía al evaluar ese
subquery (`profiles_select`, ya vigente hoy) no referencia `exercise_library` en absoluto —
no hay ciclo. Analíticamente parece seguro. **Aun así, decisión tomada abajo: no vamos por ese
camino**, no porque sea inseguro sino porque el proyecto ya tiene un patrón probado y más simple
para esto (ver Decisión de arquitectura).

## Decisión de arquitectura — RLS vs. Server Action con `createAdminClient()`

**Dos opciones evaluadas:**

**Opción A — Nueva policy RLS con `is_admin`:**
```sql
CREATE POLICY "exercise_library_admin_update_global"
  ON public.exercise_library FOR UPDATE
  USING (is_global = true AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ))
  WITH CHECK (is_global = true AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ));
```
Pro: protección a nivel de base de datos, independiente de que el código de la Server Action
sea correcto (defensa en profundidad real). Contra: introduce el patrón que el proyecto evitó
deliberadamente en v13 (`is_admin` dentro de una policy), aunque en una tabla distinta y sin el
mismo riesgo estructural — igual es una superficie nueva para un tipo de bug que ya costó una
migración de emergencia una vez. Requiere probarse contra recursión/perf antes de confiar en
ella ciegamente.

**Opción B — Server Action dedicada con `createAdminClient()` (recomendada):**
Sin policy RLS nueva. Una Server Action nueva y separada (no se toca
`updateLibraryExerciseAction`, que sigue sirviendo solo el caso trainer-propio) que:
1. Confirma que hay un usuario autenticado (`createClient()` normal).
2. Usa `createAdminClient()` para leer `is_admin` de ese usuario — nunca confía en nada que
   venga del cliente.
3. Si no es admin: devuelve error genérico, no continúa.
4. Vuelve a leer la fila objetivo con `createAdminClient()` y confirma `is_global === true` del
   lado servidor (no confía en un flag que mande el cliente) — si el ejercicio no es global,
   error explícito ("esta acción es solo para ejercicios globales", el trainer debe usar la
   acción normal para los suyos).
5. Si pasa ambos checks, hace el `UPDATE` con `createAdminClient()` (bypassa RLS
   intencionalmente, mismo patrón que `changePlanAction` en `app/admin/actions.ts:28-40`).
6. Confirma explícitamente `count`/filas afectadas antes de devolver `{ success: true }` — no
   asumir éxito por ausencia de error (el bug de falso-positivo ya descrito arriba).

**Decisión: Opción B.** Es el patrón que el proyecto ya usa y ya probó para exactamente este
tipo de caso (`app/admin/actions.ts`), consistente con la lección aprendida en v13 de mantener
`is_admin` fuera de las policies. No se agrega ninguna policy RLS nueva. La protección real
vive en la Server Action, verificada server-side en cada paso, nunca en el cliente.

**Trade-off reconocido explícitamente (no en silencio):** con la Opción B, si en el futuro
alguien agrega OTRO camino de código que haga `UPDATE` sobre `exercise_library` sin pasar por
esta Server Action específica, no hay una policy RLS que lo frene — la protección depende de
que todo el código pase por acá. Es el mismo trade-off que el proyecto ya acepta hoy para
`profiles.plan` y el resto de las acciones de `/admin`. Si en el futuro se prefiere defensa en
profundidad real, la Opción A queda documentada y lista para agregarse sin rehacer nada de esto.

## 0.1 Hallazgo real al implementar Fase 1 — segundo consumidor de `ExerciseLibrary`

El spec original (y la investigación previa) solo mapeó `app/dashboard/library/page.tsx` como
consumidor de `components/trainer/ExerciseLibrary.tsx`. Al tipar la prop `isAdmin` como
obligatoria, `tsc` encontró un **segundo punto de entrada** no mapeado:
`app/dashboard/routines/page.tsx` (pestaña "Biblioteca" dentro de `/dashboard/routines?tab=
biblioteca`, línea 44) — la misma biblioteca embebida en otra pantalla, con su propia query de
`profile` (línea 17-18, hoy trae `role, full_name`).

Corregido con el mismo patrón que `library/page.tsx`: se agregó `is_admin` a esa misma query
(`role, full_name, is_admin`) y se pasa `isAdmin={profile?.is_admin ?? false}` al componente.
Sin inconsistencia entre los dos puntos de entrada, verificado.

**Implicación para las fases siguientes, documentada para no perderla de vista:** hay **dos**
rutas donde `ExerciseLibrary.tsx` se renderiza (`/dashboard/library` y `/dashboard/routines?tab=
biblioteca`), no una — la Fase 2 (dark mode) solo toca el componente compartido así que no
cambia nada ahí, pero la Fase 3 (QA final) debe verificar el flujo completo en **ambas** rutas,
no solo en `/dashboard/library`.

## 1. Server Action nueva

Archivo: `app/dashboard/library/actions.ts` (se agrega función, no se modifica ninguna de las
tres existentes).

```ts
export async function updateGlobalExerciseAction(id: string, data: LibraryExerciseData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles").select("is_admin, email").eq("id", user.id).single();
  if (!profile?.is_admin && profile?.email !== "gerkann@gmail.com") {
    return { error: "No autorizado" };
  }

  const { data: target } = await admin
    .from("exercise_library").select("is_global").eq("id", id).single();
  if (!target?.is_global) {
    return { error: "Este ejercicio no es global — usá la edición normal." };
  }

  const { error, count } = await admin.from("exercise_library").update({
    name: data.name.trim(),
    name_en: data.name_en ?? null,
    category: data.category ?? null,
    subcategory: data.subcategory ?? null,
    muscle_group: data.muscle_primary ?? "otro",
    muscle_primary: data.muscle_primary ?? null,
    muscle_secondary: data.muscle_secondary ?? null,
    equipment: data.equipment ?? null,
    level: data.level ?? 2,
    youtube_url: data.youtube_url ?? null,
    description: data.description ?? null,
  }, { count: "exact" }).eq("id", id);

  if (error) return { error: error.message };
  if (!count) return { error: "No se pudo actualizar (0 filas afectadas)." };

  revalidatePath("/dashboard/library");
  return { success: true };
}
```

Detalle exacto de implementación (nombres de variables, si usar `count: "exact"` o un
`.select()` posterior) se termina de ajustar en la fase de implementación — lo que no cambia es
la secuencia de 3 checks server-side (autenticado → admin → target realmente global) y la
verificación explícita de filas afectadas antes de devolver éxito.

## 2. UI — dónde aparece el botón

`components/trainer/ExerciseLibrary.tsx`. Cambios:

- `Props` de `ExerciseLibrary` gana `isAdmin: boolean`.
- `app/dashboard/library/page.tsx` consulta `is_admin` junto con `role` (misma query, un campo
  más) y lo pasa como prop — **usando el cliente normal para esta lectura** (leer el propio
  `is_admin` vía `auth.uid() = id` ya está permitido por `profiles_select`, no hace falta admin
  client acá; el admin client se reserva para la escritura autorizada, no para esta lectura de
  UI que solo decide si mostrar un botón).
- `ExerciseCard` gana la prop `isAdmin` y extiende la condición de la línea 45:
  ```tsx
  const isOwn = !ex.is_global && ex.trainer_id === trainerId;
  const canEdit = isOwn || (ex.is_global && isAdmin);
  ```
  El botón de editar (líneas 56-63) pasa a condicionarse por `canEdit` en vez de `isOwn`.
- **Badge distinto para el caso admin+global**, no reutilizar "Mío" (sería literalmente falso —
  el ejercicio no es del admin, es compartido). Nuevo badge, ej. "Compartida" con tratamiento
  visual distinto (no verde/marca como "Mío", algo más neutro que comunique "estás editando
  algo compartido por todos", con soporte dark, tokens ya establecidos) — visible **solo para
  admin**, para que quede claro en el momento de tocar el botón que el impacto es global, no
  privado. El resto de los trainers no ve ningún badge nuevo en los ejercicios globales (siguen
  viéndolos exactamente igual que hoy).
- `ExerciseModal` no necesita saber si es admin o no — recibe el ejercicio a editar
  (`editing`), y quien decide qué Server Action llamar es el componente padre o el propio modal
  mirando `editing.is_global` + una prop `isAdmin` que ya le llegó. Definido en plan: la forma
  más simple es que `ExerciseModal` reciba `isAdmin` y en `handleSave` decida
  `editing?.is_global && isAdmin ? updateGlobalExerciseAction : updateLibraryExerciseAction`.

## 3. Dark mode — alcance de esta tarea

`ExerciseLibrary.tsx` completo (`ExerciseCard` + `ExerciseModal` + la vista de categorías/
subcategorías/búsqueda del componente principal) **no tiene ningún soporte dark mode hoy** —
confirmado, cero `dark:`/`var(--...)` en todo el archivo. El shell (`components/ui/Modal.tsx`)
sí lo tiene.

**Decisión: dark mode completo de `ExerciseLibrary.tsx` entra en el alcance de esta tarea, no
se acota solo al botón nuevo.** Razón: el botón nuevo y el badge "Compartida" nacen exactamente
dentro de `ExerciseCard`/`ExerciseModal` — enviarlos ya dark-aware pero dejando el resto del
mismo archivo en claro fijo produciría una tarjeta/modal a medias (parte adaptada, parte no)
dentro de un dashboard que ya es oscuro por default para todo el mundo. Es precisamente el
"parche después" que se pidió evitar. El costo adicional es acotado (un solo archivo, patrones
ya probados y reusables de `TemplateForm.tsx`/`ActiveAssignmentCard.tsx`: `var(--text-primary)`
para texto genérico, `var(--card-bg)`/`var(--card-border)` para superficies, `dark:` de
Tailwind para el resto). Los colores dinámicos por categoría (`cat.color`/`cat.bg`) siguen el
mismo criterio ya usado en el picker del armador (Fase 2 de `template-form-redesign.md`): son
chips de dato autocontenidos, se mantienen salvo que algún par específico falle contraste al
verificarlo.

### 3.1 Contraste calculado de los badges "Mío"/"Compartida" (decisión explícita, no descuido)

Ambos badges quedaron sin `dark:` en la implementación — confirmado que es una decisión, con el
cálculo real, no un olvido:

- **"Mío"** (`bg-brand-50` `#EEEDF9` / `text-brand-600` `#4239A3`): luminancia relativa
  `0.8557` / `0.0674` → contraste **7.72:1** (pasa AAA).
- **"Compartida"** (`bg-amber-50` `#FFFBEB` / `text-amber-700` `#B45309`): luminancia relativa
  `0.9626` / `0.1591` → contraste **4.84:1** (pasa AA — el texto es 10px bold, no llega al
  umbral de "texto grande", aplica el mínimo de 4.5:1 normal).

Ambos pares son opacos y fijos, no dependen del fondo de la página — el contraste es idéntico
en claro y en oscuro, misma justificación matemática que los chips de categoría/nivel del
picker del armador. Se mantienen sin `dark:` a propósito.

## 4. Cómo se prueba — plan con usuarios reales, no asumido

**Nunca se edita un ejercicio global real de producción para probar esto** — se crea uno
temporal exclusivamente para el test, vía script admin, y se borra al final junto con las
cuentas de prueba.

1. Crear cuenta trainer QA "A" (no-admin, `is_admin` queda en su default `false`).
2. Crear cuenta trainer QA "B" y, vía script con `createAdminClient()`, hacer
   `UPDATE profiles SET is_admin = true WHERE id = <B>` — temporal, se revierte borrando la
   cuenta al final (nunca se toca `gerkann@gmail.com`, la cuenta admin real, para este test).
3. Vía script admin, insertar un ejercicio global temporal (`is_global = true`, `trainer_id =
   null`, nombre reconocible tipo "QA TEMP — borrar").
4. **Como A (no-admin), en la UI**: confirmar que el ejercicio global temporal aparece en la
   biblioteca (ya se podía ver hoy) pero **sin** botón de editar ni badge nuevo.
5. **Como A (no-admin), bypass directo**: llamar `updateGlobalExerciseAction` (o el UPDATE
   equivalente) contra el ejercicio global temporal. Confirmar que devuelve error explícito, no
   un falso `{ success: true }`, y que el ejercicio no cambió en la base.
6. **Como A (no-admin), regresión**: confirmar que A todavía puede editar sus propios ejercicios
   (`is_global = false`, `trainer_id = A`) exactamente como antes — no romper lo que ya
   funcionaba.
7. **Como B (admin), en la UI**: confirmar que el botón de editar y el badge "Compartida" **sí**
   aparecen en el ejercicio global temporal. Editar `youtube_url`, guardar, confirmar que
   persiste.
8. **Como B (admin), límite que no debe cruzarse**: confirmar que B **no** puede editar un
   ejercicio propio de OTRO trainer no-admin (`is_global = false`, `trainer_id` de un tercero)
   — ser admin no debe traducirse en poder tocar bibliotecas privadas ajenas, solo las globales.
9. Verificar en dark **y** en claro (toggle explícito) que el botón/badge nuevos y el modal
   completo se ven bien en ambos modos, en 375×812 (mismo estándar ya usado en las tareas
   anteriores).
10. Limpieza: borrar el ejercicio global temporal, las cuentas A y B, confirmar con una consulta
    de verificación que no quedó nada.

## 4.1 Hallazgo metodológico en Fase 3 — dos tabs del mismo navegador comparten sesión

Al armar la verificación de Fase 3 con dos cuentas simultáneas (A2 no-admin, B2 admin) en dos
tabs del navegador, la primera pasada dio un resultado sospechoso: B2 (recién logueada en una
tab nueva) no veía el botón ni el badge "Compartida" en el ejercicio global — igual que A2. La
tentación fue leerlo como un bug de la UI. Antes de concluir eso, se verificó el estado real de
la sesión en esa tab (`document.body.innerText` mostraba el nombre de la cuenta logueada) y
confirmó que la tab seguía autenticada como A2, no B2 — **dos tabs del mismo navegador
comparten cookies/sesión de Supabase**, así que loguearse en una tab pisa la sesión de la otra,
no las mantiene aisladas. No era un bug de esta feature.

**Corrección aplicada:** login secuencial en una sola tab (logout explícito → login de la otra
cuenta) en vez de dos tabs en paralelo, para cualquier prueba futura que necesite dos sesiones
de usuario distintas en este proyecto — anotado acá para no repetir la misma falsa alarma.

## Boundaries

- **Siempre:** verificar `is_admin` server-side con `createAdminClient()`, nunca confiar en un
  flag del cliente; re-confirmar `is_global` server-side antes de aplicar el UPDATE de admin;
  confirmar filas afectadas antes de devolver éxito; probar con cuentas reales, no solo lectura
  de código; nunca editar un ejercicio global real de producción durante las pruebas.
- **Preguntar antes:** agregar la policy RLS de la Opción A (queda documentada pero no se
  implementa salvo pedido explícito); cualquier cambio a `updateLibraryExerciseAction`/
  `createLibraryExerciseAction`/`deleteLibraryExerciseAction` existentes (esta tarea solo suma
  una función nueva, no las toca).
- **Nunca:** dar por exitosa una operación sin confirmar filas afectadas; dejar que un admin
  edite bibliotecas privadas de otros trainers; dejar el modal a medio adaptar a dark mode.

## Success Criteria

- [x] Botón "Editar" visible en un ejercicio global **solo** si `is_admin` — verificado en los
  dos consumidores (`/dashboard/library` y `/dashboard/routines?tab=biblioteca`).
- [x] Badge "Compartida" (no "Mío") visible en ese caso, solo para admin — ídem, dos
  consumidores.
- [x] `updateGlobalExerciseAction` nueva, sin tocar las 3 Server Actions existentes.
- [x] Verificado con cuentas reales: no-admin no puede editar globales (ni UI ni bypass
  directo, con la fila releída de la base en ambos casos), admin sí puede (persistencia
  confirmada en base, no solo el toast), admin no puede editar bibliotecas privadas ajenas
  (fila de otro trainer releída sin cambios), no-admin sigue editando las propias sin cambios.
- [x] `ExerciseLibrary.tsx` completo con soporte dark mode (no solo el botón nuevo), verificado
  con `getComputedStyle` real en 375×812, ambos modos, ambos consumidores.
- [x] Ningún ejercicio global real de producción tocado durante las pruebas — todo sobre
  registros temporales creados y borrados para cada ronda.
- [x] `tsc`/`build` limpios en el estado final.

## Open Questions — resueltas

1. ✅ Opción B confirmada (Server Action + `createAdminClient()`, sin policy RLS nueva).
2. ✅ Badge "Compartida" confirmado — comunica mejor que el impacto de editar es sobre todos
   los entrenadores, no solo una etiqueta técnica como "Global".
3. ✅ Alcance completo de dark mode en `ExerciseLibrary.tsx` confirmado.
