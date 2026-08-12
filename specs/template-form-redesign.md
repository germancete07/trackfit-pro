# Spec: Rediseño del flujo de armado de rutinas (lado entrenador)

## Estado
✅ Aprobado — Fase 0 (incluyendo el fallback `'dark'` literal confirmado explícitamente) y el
resto de las secciones (1-4, Accesibilidad, Responsive, Testing, Boundaries, Success Criteria)
aprobados. Open Questions resueltas abajo con la opción recomendada. Pasando a fase de Plan.
Spec organizado por pantalla/componente a propósito, mismo formato que
`specs/landing-full-dark-retheme.md`, para que cada checkpoint sea revisable por separado.

## Contexto

Motivación real, confirmada hoy en una demo en vivo: el entrenador confundió "Agregar
ejercicio" con "Crear rutina" — jerarquía visual rota entre acción principal y secundaria, no
un detalle estético. En el mismo día se corrigió un bug real en `TemplateForm.tsx` (el banner
de error de validación se renderizaba fuera de pantalla — ya commiteado, **se mantiene, no se
toca ni se revierte**).

Alcance confirmado: `components/trainer/TemplateForm.tsx` (armador + trigger del selector),
`components/trainer/ExerciseLibraryPicker.tsx` (selector de biblioteca, vía `components/ui/Modal.tsx`),
`components/trainer/ActiveAssignmentCard.tsx` (vista de rutina asignada en el perfil del
alumno, del lado del entrenador), `components/trainer/TemplateLibrary.tsx` +
`app/dashboard/templates/page.tsx` (lista de plantillas). Lado del alumno queda para otra
tarea. Es un rediseño visual + de jerarquía de interacción — **cero cambios de lógica**: chips
de reps/tiempo, validación de descalce, bloques de superserie A-E, drag para reordenar, picker
jerárquico, export a PDF, todo se preserva exactamente como funciona hoy.

## Objetivo

Un entrenador arma o edita una rutina y, en cualquier punto del flujo, distingue de un vistazo
cuál es la acción principal de la pantalla sin dudar — la confusión de hoy no debe poder repetirse
por diseño, no por casualidad. El movimiento (transiciones, loading, hover) comunica estado y
jerarquía, no decora. Verificado en viewport móvil real (Android/Chrome emulado), no solo
desktop — mismo criterio que el fix de hoy, porque el reporte vino de ahí.

## Fase 0 — Fundaciones (antes de tocar cualquiera de los 5 archivos)

Dos cambios fundacionales, ninguno específico del armador, ambos compartidos por toda la app —
por eso van separados y explícitos en su propia fase, no mezclados dentro de la tarea del
armador ni entre sí.

### 0.1 Mecanismo de dark mode (distinto al de la landing, a propósito)

La landing es oscura *siempre*, sin toggle, y por eso se decidió no tocar la clase `.dark` del
dashboard (`specs/landing-full-dark-retheme.md`). **Acá es la situación opuesta**: estos 5
archivos ya viven dentro del dashboard, que **ya tiene dark mode togglable por el usuario**
(persistido en `localStorage`, aplicado a `<html>` solo dentro de `/dashboard`) y varios
componentes compartidos ya leen esas variables (`Input`, `Card` vía `--card-bg`/`--input-bg`/
etc.). Usar el mecanismo `.dark` existente acá es lo correcto, no una excepción.

**Hallazgo real que cambia el plan:** `components/ui/Button.tsx` — el componente compartido
que usan los 5 archivos en alcance para *todos* sus botones — **no tiene ningún variant de
dark mode** en ninguna de sus 4 variantes (`primary`/`secondary`/`ghost`/`danger`). Hoy, en
dark mode, cualquier botón de la app (no solo el armador) se ve sin adaptar. Esto es la base
literal de la que depende arreglar la jerarquía visual del armador — no tiene sentido afinar
cuándo "Crear rutina" se distingue de "Agregar ejercicio" en dark mode si el botón en sí no
tiene tratamiento de dark mode.

**Decisión: arreglar `Button.tsx` es la Fase 0, antes de tocar cualquiera de los 5 archivos.**
Es un componente compartido — el cambio tiene radio de impacto sobre *toda* la app, no solo
el armador (asunción marcada explícitamente, no en silencio: ver Open Questions). Se acota el
riesgo porque es una adición pura (agregar `dark:` donde no había nada), no un cambio de
comportamiento existente — hoy en dark mode ya se ve sin adaptar, así que no hay un estado
"correcto" previo que se pueda romper.

**No se tocan los valores de `:root`/`.dark` en `app/globals.css`** (`--card-bg`,
`--text-primary`, el degradado de `body::before`, etc.) — esos son compartidos por *toda* la
app, cambiar sus valores está fuera de este alcance (mismo criterio que llevó a no tocar
`.dark` global en la landing, aplicado en sentido inverso: acá sí se usa el mecanismo, pero no
se tocan los valores compartidos). Para el lenguaje "violeta-carbón" pedido (`#0D0C14`/
`#100E18`/`#8B7FFF`), se agregan variables **nuevas y propias** de este alcance
(`--armador-accent-bright`, etc.) en el mismo bloque `.dark` de `globals.css`, sin pisar las
existentes — mismo mecanismo (CSS vars + `.dark`), sin ensanchar el radio de impacto a
componentes que no están en esta tarea.

### 0.2 Dashboard arranca en oscuro por default (nuevo requisito, confirmado por el dueño del producto)

Mismo criterio que la landing: sin preferencia guardada, oscuro — no un toggle escondido que
hay que descubrir. **Importante, ya aclarado y respetado:** si el usuario tiene una preferencia
explícita guardada (`"light"`, `"dark"`, o incluso `"system"` — ver por qué `"system"` cuenta
como explícita más abajo), esa preferencia se respeta exactamente igual que hoy. El cambio de
default solo afecta al caso "nunca tocó la configuración de tema".

**El pedido menciona un archivo (`app/layout.tsx`), pero el mecanismo real toca tres — se
verificó leyendo el código, no asumido, para no dejar un fix a medias:**

1. **`app/layout.tsx`** — el script anti-flash inline (línea ~39-51). Hoy:
   ```js
   var stored = localStorage.getItem('tf-theme');
   var theme = stored || 'system';
   var wantsDark = theme === 'dark' || (theme === 'system' && matchMedia(...).matches);
   ```
   Este script ya **colapsa** "no hay nada guardado" y "está guardado como `'system'`" en la
   misma rama (`stored || 'system'`) — pero son casos distintos: `'system'` guardado es una
   elección explícita del usuario (ver punto 3), mientras que `null` es "nunca tocó nada". Hay
   que separarlos, no solo cambiar el fallback final.

2. **`app/dashboard/layout.tsx` (línea 61)** — `const defaultTheme = (profile.theme_preference
   ?? "system")`. Este es el fallback **del lado del servidor** (columna `theme_preference` en
   `profiles`, no localStorage) que alimenta el estado inicial de `ThemeProvider`. Si se
   arregla *solo* el script del punto 1 y se deja esta línea como está, un usuario sin
   preferencia (ni en DB ni en localStorage) va a ver: pintado oscuro por el script anti-flash
   → React hidrata → `ThemeProvider` monta con `defaultTheme="system"` (por esta línea) →
   resuelve vía `matchMedia` → si el SO del dispositivo está en claro, **saca la clase `dark`
   apenas termina de cargar** → flash visible de oscuro a claro, exactamente el tipo de bug que
   el script anti-flash existe para evitar, reintroducido por una inconsistencia entre dos
   fallbacks que hoy dicen cosas distintas.

3. **`components/shared/ThemeProvider.tsx`** — revisado, **no necesita cambios de código**: ya
   maneja `"dark"` como valor literal correctamente (`getResolved`, línea 25). El problema no
   está acá, está en qué valor le llega como `defaultTheme` desde el punto 2 — una vez that se
   corrige, este archivo ya se comporta bien sin tocarlo.

**Por qué `"system"` guardado sí cuenta como preferencia explícita (no se toca):** en
`ThemeProvider.tsx`, `setTheme()` persiste `"system"` en `localStorage`/DB cuando el usuario
elige esa opción en Configuración — es una decisión real ("quiero que seas mi SO"), distinta de
"nunca abrí esa pantalla". Tratar ambas igual (como hace el código actual) es precisamente el
bug que hay que corregir, no algo a preservar.

**Confirmación explícita del valor del fallback (para no dejar ambigüedad):** el pedido del
dueño del producto es "oscuro para todos por default", no "oscuro si tu SO también está en
oscuro". Por lo tanto, para `stored === null`, el nuevo fallback es el **literal `'dark'`**,
sin pasar por `matchMedia` en ningún punto — no es `'system'` reimplementado de otra forma. Un
usuario con el SO en modo claro y sin preferencia guardada en TrackFit va a ver el dashboard
**oscuro** igual. `matchMedia` sigue existiendo en el código, pero **solo** se ejecuta cuando
`stored === 'system'` explícitamente (preferencia guardada real, ver más arriba) — nunca como
fallback de "no hay nada guardado".

**Cambios propuestos (detalle de implementación, a confirmar en plan):**
- `app/layout.tsx`: reemplazar `var theme = stored || 'system';` por una rama de 3 casos:
  `stored === 'light'` → claro; `stored === 'dark'` → oscuro; `stored === 'system'` → resolver
  vía `matchMedia` (sin cambios); `stored === null` (nunca guardó nada) → **oscuro directo,
  literal, sin `matchMedia`**.
- `app/dashboard/layout.tsx` (línea 61): `const defaultTheme = (profile.theme_preference ??
  "dark")` — el literal `"dark"`, no `"system"`. Mismo principio: sin columna `theme_preference`
  en DB, el valor que recibe `ThemeProvider` como estado inicial es directamente `"dark"`, no
  algo que todavía tenga que resolver contra el SO.

**Riesgo marcado explícitamente:** este cambio toca dos archivos compartidos y sensibles
(mismo tipo de precaución que `middleware.ts`) — `app/layout.tsx` afecta *toda* la app
(incluida la landing, login, register), no solo el dashboard. Se verifica explícitamente en el
plan que la landing/login/register siguen sin verse afectadas (ya tienen su propio guard
`isDashboard` en el script, que no cambia), y que el flash real desaparece probando con
`localStorage` limpio de verdad, no solo leyendo el código.

### 0.3 Hallazgo posterior a la aprobación inicial: la columna `profiles.theme_preference` nunca es `NULL`

Verificado antes de arrancar la implementación (a pedido explícito del usuario, no asumido):
`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS theme_preference TEXT DEFAULT 'system'`
(`supabase/migration_v10.sql`). En Postgres, `ADD COLUMN ... DEFAULT` rellena también las filas
existentes con ese valor — no las deja en `NULL`. Y ningún flujo de creación de perfil
(`handle_new_user()` en `schema.sql`, `registerTrainerAction`, `createStudentAction`,
`inviteStudentAction`) pisa `theme_preference` al crear la fila. **Conclusión: ninguna fila de
`profiles`, ni vieja ni nueva, tiene o va a tener nunca `theme_preference = NULL`** — todas
nacen con el literal `'system'` de la columna.

Esto invalida el fix tal como estaba planteado originalmente en 0.2: `profile.theme_preference
?? "dark"` en `app/dashboard/layout.tsx` **nunca se dispara**, porque el valor que llega desde
la DB nunca es `null`/`undefined`, siempre es `'system'`. Sin corregir esto, Task 2 no cambia
nada para ningún usuario real (nuevo o viejo) y reintroduce el flash oscuro→claro que el spec
buscaba evitar.

**Verificación adicional pedida antes de decidir:** se confirmó en `components/shared/
ThemeToggle.tsx` que "Sistema" (💻) es una opción real y explícitamente seleccionable en
Configuración — un selector de 3 vías (Claro/Sistema/Oscuro), no un toggle binario. Por lo
tanto, a nivel de DB **no se puede distinguir** una fila en `'system'` porque el usuario nunca
abrió Configuración de una fila en `'system'` porque la eligió a propósito — ambos casos
guardan el mismo string.

**Panorama real, consultado en producción antes de decidir** (query de solo lectura, sin
mutaciones, script temporal borrado tras usarlo): 17 filas totales en `profiles` — 15 en
`'system'` (12 alumnos, 3 entrenadores), 1 en `'light'`, 1 en `'dark'`. Base chica y
mayormente conocida (proyecto en beta).

**Decisión final, confirmada por el dueño del producto con esta evidencia en mano:**
1. Nueva migración: `UPDATE profiles SET theme_preference = 'dark' WHERE theme_preference =
   'system'` — backfill de las 15 filas actuales en `'system'` a `'dark'`.
2. Misma migración: `ALTER TABLE profiles ALTER COLUMN theme_preference SET DEFAULT 'dark'` —
   para que las cuentas nuevas nazcan directo en `'dark'` en vez de `'system'` (soluciona la
   causa raíz del hallazgo 0.3, no solo el síntoma).

**Justificación registrada (verbatim del dueño del producto):** la preferencia de tema es
trivialmente reversible por el propio usuario (dos clics en Configuración), y la base de
usuarios actual es chica y mayormente conocida (beta) — el riesgo de pisar una elección real de
"Sistema" es bajo y de costo insignificante si ocurre.

**Con este backfill, la lógica de `app/dashboard/layout.tsx` (`?? "dark"`) pasa a ser una red
de seguridad para casos futuros no previstos (ej. una fila creada por un flujo que todavía no
existe y que sí inserte `NULL` explícito), no el mecanismo principal** — el mecanismo principal
ahora es el `DEFAULT` de columna corregido. Se mantiene el `?? "dark"` de todos modos, sin
costo adicional.

### 0.4 Bug real encontrado en la verificación del checkpoint: logout dejaba la clase `dark` pegada en `/login`

Encontrado al verificar el checkpoint de Fase 0 con el flujo real de logout (no solo lectura de
código) — el usuario marcó correctamente que este bug, preexistente pero antes raro (solo
afectaba a quien ya tenía `'dark'`/`'system'`+SO-oscuro guardado explícitamente), pasó a ser un
glitch de caso común en cuanto el default cambió a oscuro para todos.

**Causa raíz:** `handleLogout()` en `components/shared/Navbar.tsx` hacía `router.push("/login")`
+ `router.refresh()` — ambos son navegación cliente de Next.js (App Router), nunca recargan el
documento. El script anti-flash de `app/layout.tsx` vive en un `<script>` inline dentro de
`<head>` que solo corre en la carga inicial del documento — nunca se re-ejecuta en una
navegación cliente, así que la clase `dark` quedaba pegada del dashboard hacia `/login`.

**Impacto real, no solo técnico:** `LoginForm.tsx` usa `Input`/`Button` (con `dark:` — `Input`
ya los tenía antes de esta tarea, `Button` los ganó en la Task 1 de esta Fase 0), pero la card
de login mantiene fondo blanco fijo (`bg-white`, sin variant `dark:`). Con la clase `dark`
pegada, los campos de email/contraseña renderizaban `dark:text-white` sobre ese fondo blanco —
**texto invisible, blanco sobre blanco**, en el flujo de logout más común (cualquier usuario
saliendo de un dashboard oscuro, que ahora es el caso por default).

**Fix aplicado, mismo patrón ya existente en el codebase:** `LoginForm.tsx` (línea 32) ya
resuelve un problema análogo (cookie de sesión no leída a tiempo por el middleware) forzando
`window.location.href = "/dashboard"` en vez de `router.push` después del login, con el
comentario explícito de por qué. Se aplicó el mismo patrón en sentido inverso:
`handleLogout()` ahora usa `window.location.href = "/login"` — fuerza recarga completa del
documento, el script anti-flash vuelve a correr, la clase `dark` se remueve correctamente
porque `isDashboard` es `false` en `/login`. Cambio de una línea, sin lógica de negocio
tocada; se eliminó también la variable `router`/`useRouter()` que quedó sin uso en el archivo.

**Verificado end-to-end con el flujo real** (login → dashboard oscuro por default → click real
en "Cerrar sesión" → `/login`): `hasDark` pasa de `true` (antes del fix) a `false` (después),
campos de email/contraseña confirmados con `color: rgb(17,24,39)` sobre `background:
rgb(255,255,255)` — texto oscuro legible sobre fondo claro, no blanco sobre blanco.

## 1. Armador (`TemplateForm.tsx`)

### Jerarquía — el fix central de esta tarea

- **Botón principal** ("Crear rutina"/"Guardar cambios", ya usa `<Button type="submit"
  size="lg">`): gana `.btn-glow-hover` (mismo patrón ya usado en la landing —
  `transform`/`box-shadow` con el acento en `:hover`, ya definida en `globals.css`, se reusa
  tal cual) para que el único botón con esa micro-interacción sea, literal y exclusivamente,
  la acción principal de la pantalla. Ningún otro botón del formulario la lleva.
- **"Agregar ejercicio desde biblioteca"** (hoy: `border-2 border-dashed border-gray-200
  text-gray-400`, `h-12`, ancho completo — casi el mismo tamaño que el botón principal, eso es
  parte del problema): se reduce su peso visual real, no solo su color — pasa a `h-11` (vs.
  `h-12`/`size="lg"` del principal). **Decisión tomada durante la implementación, documentada
  acá para que no quede como si hubiera sido el valor aprobado desde el arranque:** el spec
  original proponía `h-10` (40px), pero eso queda por debajo del mínimo de 44×44px de área
  táctil recomendado para mobile — sin ningún padding adicional que lo compense, `h-10` solo ya
  incumple. Agregar padding invisible para inflar el hit-area sin tocar el tamaño visible habría
  requerido un wrapper extra o padding asimétrico, más complejo para el mismo resultado que da
  `h-11` directo: 44px exactos, exacto mínimo, y sigue siendo visualmente más chico que el
  `h-12` del submit. Se usó `h-11`, no `h-10`. Pierde el ancho completo en desktop (queda
  `w-fit` con padding horizontal, centrado, no una barra que ocupa todo el ancho como el submit), mantiene
  el tratamiento "dashed/ghost" pero ahora es inconfundiblemente más chico que el botón de
  abajo, no solo más gris.
- Todos los demás controles del formulario (toggle Reps/Tiempo, letras de bloque A-E, mover
  arriba/abajo, eliminar ejercicio, tabs de día, "Agregar día") quedan en un tercer nivel,
  claramente por debajo de "Agregar ejercicio" — se audita cada uno en la implementación para
  que ninguno compita en tamaño/peso con el submit (sin necesidad de rediseñarlos desde cero,
  la mayoría ya son pequeños; se documenta cualquier caso que no lo sea al encontrarlo).

### Dark mode

- Fondo del formulario y de las cards internas: usa `--card-bg`/`--card-border` ya existentes
  (mismo mecanismo que `Card.tsx`), no color plano nuevo.
- Textos `text-gray-900`/`text-gray-500`/etc. sin variant `dark:` (mayoría del archivo hoy):
  se agregan los `dark:` correspondientes usando los tokens ya existentes
  (`dark:text-white/90`, `dark:text-white/60`, mismo patrón que ya usa `Input.tsx`).
- El banner de error (ya commiteado hoy, con el fix de scroll — **no se toca esa lógica**)
  gana soporte dark: hoy es `bg-red-50 border-red-200 text-red-600` fijo, sin variant — se
  agrega `dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400` (mismo patrón que ya
  usa el bloque de aviso ámbar en `ActiveAssignmentCard.tsx` línea 259, que sí tiene dark
  correcto — se reusa ese criterio, no se inventa uno nuevo).

### Movimiento — al servicio de la claridad, no decorativo

- Loading real del submit: ya existe (`loading={loading}` en el `Button`, con spinner) — se
  mantiene, se verifica que se vea bien en dark (el spinner usa `currentColor`, ya debería
  adaptarse solo).
- Transición al expandir/colapsar una card de ejercicio: ya existe manejo de estado
  (`expandedId`) — se agrega una transición de altura/opacidad suave (`transition-all
  duration-200`) si hoy es un corte abrupto (a confirmar en la implementación, no asumido).
- **Nada de blobs, gradientes ambientales, líneas EKG ni movimiento continuo** — eso es
  lenguaje de la landing (marketing), no de una herramienta de trabajo diario. Confirmado
  explícitamente por el pedido, se documenta acá para que quede como límite escrito, no
  memoria.

## 1.1 Hallazgos reales encontrados al implementar la Fase 1 (Armador)

### Bug: contraste de los colores de bloque (A-E) en dark mode

`getGroupColor()` usa 5 hex fijos (`#3b82f6` azul, `#10b981` verde, `#8b5cf6` violeta,
`#f59e0b` ámbar, `#ec4899` rosa) como texto de color pleno sobre el fondo oscuro de la app en
`BlockHeader` (label "Bloque A"), los botones de letra dentro de `ExerciseRow`, y
`JoinBlockPrompt`. Calculado con luminancia relativa real (mismo método de siempre): A (azul)
da 4.22:1, C (violeta) 3.67:1, E (rosa) 4.40:1 — los tres fallan WCAG AA (4.5:1) para texto
normal contra el fondo oscuro. B (verde, 6.13:1) y D (ámbar, 7.24:1) sí pasaban.

Fix: se agregó `GROUP_COLORS_DARK` con el equivalente Tailwind "400" de cada color (más claro),
recalculado y confirmado ≥5.7:1 para los tres que fallaban (A→`#60a5fa` 6.12:1, C→`#a78bfa`
5.71:1, E→`#f472b6` 5.87:1); B y D también se subieron a su "400" por coherencia de paleta, ya
pasaban igual. `getGroupColor(grp, isDark)` ahora recibe un flag y las 3 funciones que lo
llaman (`BlockHeader`, `ExerciseRow`, `JoinBlockPrompt`) lo reciben como prop, alimentado desde
`useTheme().resolvedTheme` en el componente principal — ya existía y es reactivo, no hubo que
tocar `ThemeProvider.tsx`. Verificado en el navegador vía `getComputedStyle` sobre el "Bloque A"
real tras asignar el bloque: `rgb(96,165,250)` = `#60a5fa`, confirmado.

### Bug: chips de reps/tiempo inválidos invisibles en dark mode

La regla global `.dark input:not([type="checkbox"]):not([type="radio"]):not([type="range"])
{ background-color: var(--input-bg) !important; color: var(--input-text) !important;
border-color: var(--input-border) !important; }` (pensada para los inputs normales del
formulario) tiene más especificidad que las clases Tailwind `border-red-400 text-red-500
bg-red-50` que `RepsChips`/`TimeChips` usan para marcar un chip fuera de rango — en dark mode,
esa regla `!important` ganaba y el chip inválido se veía idéntico a uno válido. El trainer no
tenía forma de ver qué serie estaba fuera de rango.

Fix: los inputs de chip ganan `data-invalid="true"` cuando están fuera de rango, y se agregó en
`globals.css` una regla con la misma cadena `:not()` + el atributo extra (estrictamente más
específica, gana sin depender del orden): `.dark input:not(...)...[data-invalid="true"] {
background-color: rgba(248,113,113,0.12) !important; color: #f87171 !important; border-color:
#f87171 !important; }`.

**Nota de verificación:** el pane de este entorno no compone frames de forma consistente
durante toda la sesión (limitación ya documentada); `getComputedStyle` sobre un elemento ya
pintado devolvía valores obsoletos incluso después del cambio real de atributo. Se confirmó que
esto era un artefacto de refresco (no un bug real) clonando el nodo y re-adjuntándolo — el
recálculo forzado mostró los valores correctos (`rgba(248,113,113,0.12)`) de inmediato. Se
documenta para no repetir la misma falsa alarma en fases futuras: ante un `getComputedStyle`
que no refleja un cambio de atributo/clase reciente, forzar recálculo (clonar+reemplazar el
nodo, o recargar la página) antes de asumir que el CSS está mal.

### Otros ajustes de dark mode aplicados en `TemplateForm.tsx`

Banner de error (mismo patrón `dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400`),
avisos ámbar de descalce de series (mismo patrón ya usado en `ActiveAssignmentCard.tsx`:
`dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-400`), texto rojo de rango
(`dark:text-red-400`), bordes `border-brand-200`/`border-brand-400`/`ring-brand-100` de
`ExerciseRow` (sin cobertura por las reglas globales `.dark`, que solo cubren gris/inputs).
Banner de borrador: color de texto `#534AB7` fijo daba 2.24:1 contra el fondo oscuro (falla AA)
— cambiado a `text-brand-500 dark:text-brand-300` (`#8884DE`, 4.74:1, calculado). Transición de
apertura de card de ejercicio: se reusó la clase `.animate-card-in` ya existente (fade + slide
10px, 250ms) en vez de crear una nueva — hoy era un corte abrupto.

## 3.1 Hallazgo real en Fase 3 (`ActiveAssignmentCard.tsx`) — misma clase de bug que 1.1

El panel "Editar días" usaba `bg-white dark:bg-[#2A2A40]` para su fondo. En dark mode, la regla
global `.dark .bg-white { background-color: rgba(255,255,255,0.06) !important; }` tiene la
misma especificidad que la clase generada por `dark:bg-[#2A2A40]` (ambas `.dark` + una clase) —
en la primera revisión se vio un fondo oscuro razonable y se dio por bueno, pero era la regla
global la que ganaba por orden de aparición, no el valor `#2A2A40` que el código realmente
pedía: coincidencia de tono, no el mecanismo funcionando. Mismo tipo de bug que el de los chips
inválidos (1.1) — corregido con el mismo criterio: se sacó `dark:bg-[#2A2A40]` (clase muerta) y
`bg-white`, se agregó `data-elevated="true"` al div, y una regla dirigida en `globals.css`
(sección "Dark mode — background overrides"): `.dark .bg-white[data-elevated="true"] {
background-color: #2A2A40 !important; }` — estrictamente más específica que la regla global,
gana siempre, no por casualidad. Verificado con `getComputedStyle` sobre datos reales:
`rgb(42, 42, 64)` = `#2A2A40` exacto.

## 2. Selector de biblioteca (`ExerciseLibraryPicker.tsx` vía `Modal.tsx`)

### Hallazgo real en `Modal.tsx`

El título del modal está **hardcodeado en `#111827`** (gris oscuro fijo, línea 130) sin
importar el tema — hoy, si alguien abriera este modal en dark mode, el título quedaría casi
invisible contra `--surface-elevated` oscuro (`#1E1E2E`). Es un bug de dark mode preexistente,
no introducido por esta tarea, pero se corrige acá porque el picker es parte del alcance y
depende de `Modal.tsx` para su propio header. Se cambia a `var(--text-primary)` (mismo token
que ya usa el resto de la app), consistente con que el subtítulo (línea 135, `#6b7280`) también
pasa a un token que responda a tema.

### Categorías (`lib/exerciseCategories.ts`)

Los colores de categoría (`bg`/`color` por categoría, ej. `#FAEEDA`/`#854F0B` para "Tren
inferior") son pasteles pensados para fondo claro — **se mantienen sin cambios**: son chips de
dato/categoría, no superficie ni texto de UI — mismo criterio ya aplicado en el retheme de la
landing a las 4 mini-cards de color del mockup del dashboard (se mantuvieron intactas porque
son datos coloreados, no parte del sistema de superficie). Se verifica visualmente en dark que
sigan siendo legibles como chips pequeños; si algún par específico falla contraste se ajusta
puntualmente, no se rediseña la paleta completa de categorías.

### Resultados de búsqueda / lista de ejercicios

Texto y hover (`var(--text-primary)`, `var(--text-secondary)`, `var(--surface-input)` en
hover) — ya usa variables en gran parte (confirmado en el código leído), se completa donde
falte.

## 2.1 Hallazgos reales encontrados al implementar la Fase 2 (Selector de biblioteca)

`Modal.tsx` tenía más hardcode del que el spec original identificó: no solo el título/subtítulo
(`#111827`/`#6b7280`), sino también el botón de cerrar (`background: rgba(0,0,0,0.06)`, `color:
#6b7280`) y los bordes de header/footer (`rgba(0,0,0,0.07)`) — todos fijos, pensados para fondo
claro. Se corrigieron los cuatro con las CSS vars ya existentes en `globals.css`
(`--text-primary`, `--text-secondary`, `--surface-input`, `--surface-elevated-border`), mismo
mecanismo que ya usa `bg`/`panelBackground` en el propio archivo — no una convención nueva.

`ExerciseLibraryPicker.tsx` tenía el mismo patrón repetido en 6 lugares más: botón "volver"
(mismo tratamiento que el botón cerrar), ícono de búsqueda, textos "Cargando biblioteca...", "Sin
resultados", "Sin ejercicios en esta categoría" y el link del footer — todos `#9ca3af` fijo, que
resultó ser exactamente el valor light de `--text-secondary` ya definido (coincidencia útil, se
reemplazó 1:1). El link violeta "+ Crear en biblioteca" (`#534AB7`) tenía el mismo problema de
contraste ya encontrado en Fase 1 (2.37:1 contra el panel del modal en dark, calculado) — se
resolvió igual que el banner de borrador: `useTheme().resolvedTheme` + color condicional
(`#8884DE` en dark).

Los colores pastel de `lib/exerciseCategories.ts` se confirmaron correctos sin cambios — son
pares bg/color autocontenidos y opacos (no se mezclan con el fondo de la página), así que su
contraste no depende del tema. Verificado con cálculo real en el peor caso visible
(`#854F0B` sobre `#FAEEDA` = 5.87:1) — decisión del spec original confirmada, no una excepción
nueva.

## 3. Vista de rutina asignada (`ActiveAssignmentCard.tsx`)

### Hallazgo real

- La card entera usa `border-brand-200 bg-brand-50/30` (línea 169) como tratamiento
  "destacado" — pensado para fondo claro, **sin variant dark**. En dark mode hoy se vería como
  una tinta casi blanca al 30% sobre una card oscura: pierde el efecto de "esto está
  destacado" que tiene en claro. Se agrega `dark:border-brand-500/30 dark:bg-brand-500/10`
  (mismo patrón de intensidades ya usado en el bloque ámbar de la misma pantalla, línea 259).
- Numerosos `text-gray-XXX` sin `dark:` (nombre de rutina, fechas, "Estructura de la rutina",
  nombres de ejercicio en los chips) — se completan con los tokens ya usados en el resto del
  archivo (el bloque de edición de días, líneas 240-266, ya lo hace bien — se replica ese
  criterio al resto del componente en vez de inventar uno nuevo).
- Botones de acción del footer (Regenerar/Limpiar duplicados/Cancelar) usan `variant="ghost"`
  con colores de texto custom (`text-amber-600`, `text-blue-500`, `text-red-400`) sin `dark:` —
  se completan de la misma forma.

### Jerarquía

Esta card ya tiene una jerarquía razonable (acciones primarias arriba — Editar/Cambiar/
Exportar — vs. acciones destructivas/avanzadas abajo en `ghost`) — no se rediseña la
estructura, solo se corrige dark mode y se revisa que "Editar rutina" (la acción más común)
tenga suficiente peso frente a "Cambiar" (menos común) — hoy ambas son `variant="secondary"`
del mismo tamaño, a evaluar en la implementación si conviene diferenciarlas o si alcanza con
que ambas sean claramente secundarias frente al resto de la pantalla (no hay una acción
"primaria" obvia en esta card específica, a diferencia del armador).

## 4. Lista de plantillas (`TemplateLibrary.tsx` + `templates/page.tsx`)

### Hallazgo real

`TemplateLibrary.tsx` **no tiene ningún `dark:` en todo el archivo** — nombre de rutina,
descripción, contador de ejercicios/alumnos asignados, botones de ícono (duplicar/eliminar),
todo es color claro fijo. Se completa con los mismos tokens ya establecidos en los otros
archivos de este spec.

### Jerarquía

Cada card ya separa "Editar" (`primary`, tamaño `sm`) de "Asignar" (`secondary`, tamaño `sm`) —
correcto en principio. Se verifica que, tras el fix de `Button.tsx` (Fase 0), esa distinción
siga siendo clara en dark mode y no se pierda.

`app/dashboard/templates/page.tsx` es un Server Component delgado (título + botón "Nueva") —
se revisa el `<h1>` (`text-gray-900` sin `dark:`) con el mismo criterio.

## 4.1 Hallazgos reales encontrados al implementar la Fase 4 (Lista de plantillas)

### Corrección al criterio de "cubierto por reglas globales" — `text-gray-200`/`text-gray-100` no están cubiertos

Las reglas globales `.dark .text-gray-XXX` de `globals.css` solo cubren de 300 a 900 —
`text-gray-200`/`text-gray-100` **no** tienen override. El separador "·" entre "N ejercicios"
y "N alumnos" en `TemplateLibrary.tsx` usaba `text-gray-200` (creyendo, incorrectamente en
revisiones anteriores, que cualquier `text-gray-*` quedaba cubierto) — corregido a
`dark:text-white/20`. Se auditaron los 4 archivos ya completados (Fases 1-3) buscando el mismo
patrón: sin otras instancias de `text-gray-100`/`text-gray-200`.

### Corrección al criterio de "cubierto por reglas globales" — variantes `hover:` nunca están cubiertas

Hallazgo más amplio, de la misma raíz: las reglas globales `.dark .text-gray-XXX`/
`.dark .bg-gray-XXX` apuntan al selector de la clase **plana** (ej. `.text-gray-600`).
Tailwind genera `hover:text-gray-600` como una clase distinta (`.hover\:text-gray-600:hover`),
que esa regla global **no** matchea — se había asumido incorrectamente en Fases 1 y 3 que
"cubierto en su valor base" implicaba "cubierto también en hover". Auditado y corregido en
`TemplateForm.tsx` (ya aprobado en Fase 1, fix suplementario de baja severidad — son estados
`hover`, no legibilidad de base): botones de mover arriba/abajo, drag handle, número de índice,
chevron expandir/colapsar, "Descartar" del borrador, "No" de `JoinBlockPrompt`, tabs de día
inactivos. Y en `TemplateLibrary.tsx`: los dos botones de ícono (duplicar/eliminar). Ninguno de
estos gaps rompía funcionalidad ni legibilidad de base — solo el estado `:hover` no se adaptaba
a dark. Documentado acá para que quede claro que es un fix incremental sobre una fase ya
aprobada, no un cambio silencioso.

### Resto de `TemplateLibrary.tsx` / `templates/page.tsx`

Contador de ejercicios (`text-brand-500` → `dark:text-brand-300`), contador de alumnos
asignados (`text-green-600` → `dark:text-green-400`). Jerarquía "Editar" (primary, gradiente +
blanco) vs. "Asignar" (secondary, `brand-500/10` + `brand-300` en dark) verificada intacta con
datos reales tras el fix de `Button.tsx` de la Fase 0 — sin necesidad de tocar tamaños.
`app/dashboard/templates/page.tsx`: el `<h1>` (`text-gray-900`) **no necesitó cambios** — ya
está cubierto por la regla global (`.dark .text-gray-900`), contrario a lo que el spec original
asumía sin verificar.

## Accesibilidad

- Contraste de cada combinación de texto/fondo nueva o corregida se verifica con cálculo real
  (mismo método usado en toda esta serie de tareas: luminancia relativa + fórmula WCAG), no
  a ojo.
- `.btn-glow-hover` en el submit no depende de color como único indicador (también hay lift +
  brightness).
- Jerarquía de heading sin cambios estructurales — solo se revisa que no se haya introducido
  ningún salto de nivel al tocar el JSX.
- Botones más chicos ("Agregar ejercicio" pasa de `h-12` a `h-11`, no `h-10` — ver razón en la
  sección 1, `h-10` por sí solo ya incumplía el mínimo) siguen cumpliendo el mínimo de 44×44px
  de área táctil recomendado para mobile — verificado en el checkpoint de Fase 1 (medido:
  44×283px), no asumido.

## Responsive — verificación obligatoria en móvil real

Mismo criterio que el fix de hoy: el reporte del bug vino de Android/Chrome, celular, no
desktop. Cada checkpoint de este plan se verifica en **375×812 (Android/Chrome emulado, touch
real vía la técnica que ya funcionó hoy)**, no solo en 1280px desktop. Breakpoints completos:
375/768/1024/1280px.

## Tech Stack / Convenciones

- Sin cambios de arquitectura — todos los archivos ya son Client Components (`"use client"`)
  donde corresponde, sin cambios de esa naturaleza.
- Mecanismo: CSS custom properties + clase `.dark` (existente), **no** la clase permanente de
  la landing.
- Nuevas variables propuestas en `.dark` de `globals.css` (nombres sujetos a ajuste en plan):
  `--armador-accent-bright: #8B7FFF` (para glow/hover, ya definido conceptualmente en la
  landing, se reintroduce acá como variable en vez de hardcodeado). Se evalúa en el plan si
  conviene directamente reusar la variable `--accent` de la landing (hoy vive en el `<div>`
  raíz de `app/page.tsx`, fuera del alcance del dashboard) o crear una nueva — no se decide en
  este spec, es detalle de implementación.

## Testing / Verificación

- `npx tsc --noEmit` y `npm run build` limpios en cada checkpoint.
- Contraste calculado (no asumido) en cada combinación de color nueva.
- Verificación funcional de que la lógica no cambió: crear una rutina de prueba end-to-end
  (con el mismo flujo ya usado hoy para reproducir el bug), confirmar que valida, guarda y
  redirige igual que antes del rediseño.
- Verificación en viewport móvil (375×812, Android/Chrome emulado) en cada checkpoint, no
  solo al final.
- Toggle de dark mode probado explícitamente (no solo un modo) — el armador tiene que verse
  bien en los dos, dado que el usuario puede togglearlo.

## Boundaries

- **Siempre:** verificar contraste real; probar en mobile real en cada checkpoint, no solo al
  final; preservar toda la lógica existente (validación, drag-and-drop, chips, bloques,
  export) exactamente como está.
- **Preguntar antes:** cualquier cambio que toque `:root`/`.dark` global de `globals.css`
  (valores compartidos por toda la app) — ver Open Questions sobre el alcance de arreglar
  `Button.tsx`; cualquier ajuste a `lib/exerciseCategories.ts` más allá de un fix puntual de
  contraste.
- **Nunca:** cambiar lógica de negocio, validación, drag-and-drop, o el fix de scroll del
  banner de error ya commiteado hoy; agregar movimiento decorativo (blobs, gradientes
  ambientales) al armador.

## 5.1 QA final — resultado

Flujo end-to-end completo verificado con datos reales de producción (cuenta trainer + alumno
temporales, borrados al terminar), en **375×812 Android/Chrome emulado, modo oscuro**: crear
rutina → agregar ejercicio vía picker (biblioteca → categoría → subcategoría → ejercicio) →
corregir mismatch de reps → asignar bloque A (confirmado `#60a5fa` vía `getComputedStyle`) →
guardar (redirige a `/dashboard/routines`) → asignar a alumno → ver `ActiveAssignmentCard` →
exportar PDF (modal abre con preview real de la rutina) → editar (cambio de nombre persistido,
confirmado en la lista) → eliminar (confirmado, vuelve al `EmptyState`).

**Default oscuro confirmado una vez más, con `localStorage` limpio real** (no solo leído del
código): cuenta nueva registrada, `localStorage.clear()` explícito antes del login, dashboard
carga oscuro directo. Toggle explícito a "Claro" en Configuración probado: persiste
(`tf-theme: "light"`) y sobrevive un reload completo (no vuelve a oscuro). Landing (`/`) y
`/login` confirmados sin `.dark`, con `localStorage` limpio y SO en oscuro — el guard
`isDashboard` sigue funcionando, el default nuevo no se filtra fuera del dashboard.

**Modo claro sin regresión**: verificado que "Agregar ejercicio desde biblioteca" sigue en
`#9CA3AF` (gray-400 original) en claro — todos los cambios de esta tarea fueron aditivos
(`dark:`), sin tocar ninguna clase base de modo claro.

**Hallazgo fuera de alcance, no corregido a propósito**: los botones de ícono
(duplicar/eliminar) de `TemplateLibrary.tsx` tienen un área táctil real de ~26×26px
(`p-1.5` + ícono `h-3.5`), por debajo del mínimo de 44×44px recomendado — pero es un tamaño
preexistente, no introducido por este rediseño, y ajustarlo no estaba en el alcance aprobado de
ninguna tarea de este plan (solo se aprobó ajustar el tamaño de "Agregar ejercicio" en el
armador). Se deja anotado para una tarea aparte, no se toca acá sin aprobación explícita.

Jerarquía de headings confirmada sin cambios estructurales en los 5 archivos (`h1` página →
`h2` secciones del armador/card vacía → `h3` nombre de rutina en la lista) — ningún salto de
nivel introducido, solo colores.

`tsc --noEmit` y `npm run build` limpios en el estado final. Cuenta y alumno de prueba borrados
de producción.

## Success Criteria

- [ ] `Button.tsx` con soporte dark mode completo en sus 4 variantes (Fase 0).
- [ ] En el armador, el botón principal es inconfundible frente a "Agregar ejercicio" — 
  distinto en tamaño, ancho y micro-interacción, no solo en color.
- [ ] Los 5 archivos en alcance sin ningún `text-gray-XXX`/color fijo sin `dark:` remanente
  donde ya se identificaron gaps en este spec.
- [ ] Bug del banner de error (ya commiteado) intacto — verificado que sigue funcionando tras
  el rediseño, no solo asumido.
- [ ] Título del modal del picker legible en dark mode (fix del hardcode `#111827`).
- [ ] Toda la funcionalidad (chips, bloques, drag, picker, export) verificada funcionando
  igual que antes — no solo "compila".
- [ ] Verificado en 375×812 Android/Chrome emulado en cada checkpoint.
- [ ] `npx tsc --noEmit` y `npm run build` limpios.

## Open Questions — resueltas (opción recomendada en cada caso, sin objeción del usuario al pasar a Plan)

1. **Radio de impacto de arreglar `Button.tsx`:** ✅ resuelto — se arregla igual. Es una
   adición pura de `dark:` donde no existía nada; no hay estado "correcto" previo que romper
   en pantallas fuera de alcance (Alumnos, Chat, Stats, etc.), solo mejora.
2. **"Editar rutina" vs. "Cambiar" en `ActiveAssignmentCard.tsx`:** ✅ resuelto — no se
   diferencian entre sí. Ninguna es la acción "primaria" de esa card (a diferencia del
   armador), alcanza con que ambas sean claramente secundarias frente al resto de la pantalla.
3. **Orden de checkpoints:** ✅ confirmado — Fase 0 (`Button.tsx` + dashboard oscuro por
   default) → Armador (`TemplateForm.tsx`) → Selector de biblioteca
   (`ExerciseLibraryPicker.tsx`/`Modal.tsx`) → Vista de alumno (`ActiveAssignmentCard.tsx`) →
   Lista de plantillas (`TemplateLibrary.tsx`/`page.tsx`) → QA final.
