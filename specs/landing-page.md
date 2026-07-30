# Spec: Landing page pública (`app/page.tsx`)

## Estado
📝 Borrador — pendiente de revisión del usuario. No pasar a plan/tasks hasta aprobación.

## Contexto

`app/page.tsx` (raíz del proyecto) ya existe y ya es una landing completa: navbar, hero,
mockup del dashboard, features, pricing y CTA final. **No es una página nueva** — este spec
describe una reescritura in-place del contenido y el framing, no una creación desde cero.

Problema con el contenido actual: está redactado como si el cobro ya estuviera activo
("14 días gratis... Luego desde $12.000 ARS/mes", botones "Empezar prueba gratis" que llevan
directo a `/register`). Según `CLAUDE.md`, el flujo de Mercado Pago (webhook → activación de
plan) **nunca se probó end-to-end con un pago real** — es riesgoso comunicar cobro automático
antes de confirmar que funciona. El pedido actual es reencuadrar todo como **beta gratuita**:
nada de cobro todavía, precios mostrados solo como referencia de "esto vendrá".

También falta la sección "Cómo funciona" (paso a paso), que no existe en la versión actual.

## Objetivo

Un visitante sin sesión que llega a `/` entiende en 30 segundos qué es TrackFit Pro, ve cómo
funciona, ve qué incluye, ve que los planes pagos vienen a futuro (no ahora), y tiene un CTA
claro para sumarse a la beta gratuita sin fricción de pago. Un usuario con sesión activa nunca
ve esta página — sigue yendo directo a `/dashboard` (comportamiento ya implementado, sin
cambios).

**Éxito** = la página comunica "producto real en beta gratuita" sin contradecirse en ningún
punto (ningún texto o botón sugiere cobro inminente), incluye las 4 secciones pedidas, y
mantiene el guard de sesión existente.

## Alcance (confirmado por el dueño del producto — contenido no se vuelve a preguntar)

**Contenido confirmado:**
- Hero/propuesta de valor (qué es TrackFit Pro, en 30 segundos)
- Features destacadas
- "Cómo funciona" paso a paso — **sección nueva, no existe hoy**
- Planes/precios con datos reales de `lib/plans.ts` (Starter $12.000/10 alumnos, Pro
  $20.000/30 alumnos, Elite $35.000/50 alumnos), enmarcados como "esto vendrá" + badge
  "Actualmente en beta gratuita"
- CTA principal: unirse a la beta gratuita (no es registro de pago, no cobra nada)

**Decisiones técnicas que tomo yo (marcadas como asunción, corregible en la revisión):**
- Reescribo `app/page.tsx` in-place. No creo un archivo paralelo.
- Guard de sesión existente (`supabase.auth.getUser()` + `redirect("/dashboard")` si hay
  usuario) se mantiene sin cambios — ya cumple el requisito de "solo visitantes sin sesión".
- El CTA de los planes de precio (dentro de cada card) deja de decir "Empezar prueba gratis"
  y deja de ser un botón de acción primaria — pasa a texto/badge no clickeable tipo
  "Disponible próximamente", ya que estos planes representan un pago futuro, no algo a lo que
  alguien pueda "empezar" hoy. El único CTA accionable de la página es "Unirme a la beta
  gratuita", que apunta a `/register` (registro existente, sin captura de pago).
- Elimino cualquier mención a precio en el hero/subcopy (ej. "$12.000 ARS/mes") — el hero no
  debe mencionar plata en absoluto.
- Mantengo la sección de mockup del dashboard (no pedida explícitamente, pero ya existe y
  refuerza el hero visualmente) y la sección de features tal como están (6 items), salvo
  ajustes menores de copy si contradicen el framing de beta.
- "Cómo funciona" va como sección nueva entre features y pricing, con pasos separados para
  trainer y alumno (dado que son los dos roles reales del producto — ver `CLAUDE.md`).

## Estructura de secciones (orden final)

1. Navbar (sin cambios: logo, "Iniciar sesión", CTA "Empezar gratis" → `/register`)
2. Hero — badge de beta gratuita (reemplaza el actual "14 días gratis · Sin tarjeta"), título,
   subcopy sin mención de precio, botón único "Unirme a la beta gratuita" → `/register`
3. Mockup visual del dashboard (sin cambios de contenido)
4. Features destacadas (6 cards, sin cambios de contenido; revisar que ningún texto implique
   cobro)
5. **Cómo funciona (nueva)** — layout asimétrico 3/5 + 2/5: "Para vos, entrenador" (4 pasos,
   lista numerada con conector) / "Para tus alumnos" (3 pasos, panel compacto) — ver "Layout de
   'Cómo funciona'"
6. Planes/precios — mismo grid de 3 cards con datos de `lib/plans.ts`, pero:
   - Badge visible arriba de la sección: "Actualmente en beta gratuita — los planes pagos
     llegan más adelante"
   - Cada card muestra precio y features tal cual, pero el CTA por card cambia a
     "Disponible próximamente" (no clickeable, estilo deshabilitado)
7. CTA final — reemplaza "¿Listo para organizarte mejor?" / precio implícito por mensaje de
   beta: "Sumate a la beta gratuita" o similar, botón único → `/register`
8. Footer (sin cambios)

## Copy real (no lorem ipsum)

**Hero:**
- Badge: `🚀 Beta gratuita · Sin tarjeta de crédito`
- H1 (sin cambios): `Tu plataforma de entrenamiento personal`
- Subcopy (sin cambios, ya no menciona precio): `Gestioná a tus alumnos, asigná rutinas, revisá videos y seguí el progreso de cada uno — todo desde un solo lugar.`
- Botón: `Unirme a la beta gratuita`
- Texto bajo el botón (reemplaza el actual con precio): `Acceso completo, gratis durante la beta. Sin tarjeta, sin compromiso.`

**Cómo funciona — Para vos, entrenador (4 pasos — copy final, confirmado por el dueño del producto):**
1. `Armá tu rutina` — Elegí ejercicios de una biblioteca con más de 200 ejercicios y video demostrativo, definí series por repeticiones o por tiempo, y armá el plan semanal completo de cada alumno.
2. `Asignala con un click` — Se agenda sola en el calendario del alumno, sin ida y vuelta por chat.
3. `Controlá la carga real` — Cada serie que tu alumno completa (peso, reps o tiempo) queda registrada automáticamente en su historial de carga — nada se pierde en un cuaderno o en el celular del alumno.
4. `Seguí la evolución` — Mirá el progreso, los videos y los mensajes de todos tus alumnos, y cómo fue evolucionando cada uno, desde un solo panel.

**Cómo funciona — Para tus alumnos (3 pasos — copy final, confirmado por el dueño del producto):**
1. `Recibí tu rutina` — Entrás y ya sabés qué entrenar hoy: series, reps (o segundos, si es isométrico), y con qué peso.
2. `Registrá cada serie` — Cargás peso y reps al toque, sin anotarlo aparte.
3. `Recibí feedback de tu profe` — Mandá el video que quieras que revise, y respondé por chat directo con él.

**Asimetría 4 vs. 3 pasos — intencional, no un error de grilla.** El foco de venta de la
landing es el entrenador (es quien decide crear la cuenta); el bloque de alumno comunica
"acceso incluido, gratis" y no necesita el mismo peso visual. Ver "Layout de 'Cómo funciona'"
más abajo para cómo se resuelve visualmente sin quedar como una grilla pareja con un hueco.

**Pricing — badge de sección:**
`Actualmente en beta gratuita · Los planes pagos llegan más adelante`

**Pricing — subcopy (reemplaza "14 días gratis en cualquier plan..."):**
`Estos son los planes que vendrán cuando termine la beta. Por ahora, acceso completo gratis.`

**Pricing — CTA por card (reemplaza "Empezar prueba gratis"):**
`Disponible próximamente` (no clickeable — `<span>` o `<div>` con estilos de disabled, no `<Link>`)

**CTA final:**
- H2: `Sumate a la beta gratuita`
- Subcopy: `Probá TrackFit Pro gratis mientras seguimos construyendo. Sin tarjeta, sin compromiso.`
- Botón: `Crear mi cuenta`

## Verificación del flujo de `/register` (hecha antes de escribir este spec)

Confirmado leyendo `app/register/page.tsx` y `app/register/actions.ts`: es **autoregistro real
de trainer**, sin invitación previa ni token. `registerTrainerAction` crea el usuario con
`createAdminClient().auth.admin.createUser(...)` a partir de nombre/email/contraseña/espacio
enviados por el propio visitante, le asigna `role: "trainer"`, `plan: "starter"` y
`trial_ends_at` a 14 días, y redirige a `/login?registered=1`. El único bloqueo es que ya
exista una cuenta trainer con ese email (pide iniciar sesión en su lugar). No depende de que
otro trainer lo invite — es seguro usarlo como único CTA de la landing.

Nota fuera de alcance: la propia página `/register` todavía dice "14 días de prueba · Sin
tarjeta de crédito" y "Tu prueba gratuita dura 14 días" en vez de hablar de "beta gratuita".
No es contradictorio con la landing (sigue siendo cierto que no pide tarjeta), pero no queda
perfectamente alineado en tono. Este spec no toca `/register` — si se quiere unificar el
mensaje ahí también, es una tarea aparte.

## Layout de "Cómo funciona" (resuelve la asimetría 4 vs. 3 pasos)

Rechazado explícitamente: una grilla `sm:grid-cols-2` pareja con las columnas al mismo ancho
(dejaría un hueco visual bajo la columna de alumno, se lee como grilla rota, no como jerarquía
intencional — es justo el error que pidieron evitar). En su lugar, tratamiento asimétrico con
dos bloques de distinto peso visual y jerarquía tipográfica distinta, no dos celdas de grilla
iguales:

- **Contenedor de la sección**: no es un grid de 2 columnas iguales. Es un layout de
  proporción desigual — `sm:grid-cols-5` con el bloque de entrenador en `sm:col-span-3` y el
  de alumno en `sm:col-span-2`, separados por un divisor vertical sutil (`border-l` de
  `rgba(0,0,0,0.08)` con padding-left, no una card separada) desde `sm:` en adelante. En
  mobile (`<640px`) se apilan en una sola columna, entrenador primero.
- **Bloque entrenador (primario)**: encabezado propio `Para vos, entrenador` en el mismo peso
  que un `<h3>` de sección; los 4 pasos como lista numerada vertical con círculos de número
  llenos (`background: #534AB7`, texto blanco, mismo tamaño que los íconos de features:
  `h-10 w-10`) conectados por una línea vertical fina entre pasos — refuerza "son pasos de un
  proceso", no cards sueltas. Título del paso en bold, descripción en `text-gray-500` debajo,
  mismo tratamiento tipográfico que las feature cards existentes.
- **Bloque alumno (secundario)**: encabezado propio `Para tus alumnos` con el mismo `<h3>` pero
  visualmente más liviano — va dentro de un panel con fondo tenue (`rgba(83,74,183,0.04)`,
  mismo tono de marca que ya usa el disclaimer de `/register`) y `border-radius` consistente
  con el resto de la página. Los 3 pasos usan números más chicos (`h-7 w-7`, sin línea
  conectora entre ellos — no hace falta transmitir "proceso largo", es una lista corta) y texto
  más chico (`text-sm` en vez del `text-base` del bloque entrenador). El conjunto entero del
  panel queda visualmente más compacto que el bloque entrenador incluso después de tener un
  paso menos — la diferencia de tamaño de número + tipografía + fondo distintivo hace que el
  desbalance de alto se lea como "este bloque es una nota de acompañamiento", no como "a esta
  columna le falta contenido".
- **Por qué no cards uniformes tipo grid de features**: replicar el patrón de las 6 feature
  cards acá (mismo tamaño, mismo peso) para 4+3 ítems reforzaría la lectura de grilla rota. El
  tratamiento de lista numerada con conector (entrenador) vs. panel compacto (alumno) es un
  patrón visual distinto al de features, así que no compite ni se confunde con esa sección de
  arriba.
- **Accesibilidad de este layout**: cada bloque es su propio `<h3>` + lista (`<ol>`, ya que el
  orden importa — son pasos secuenciales), no un `<div>` genérico. El divisor `border-l` es
  puramente decorativo (no lleva texto ni semántica), no requiere `aria-hidden` porque no es un
  elemento separado, es un borde de contenedor.

## Datos de planes (fuente: `lib/plans.ts`, no hardcodear en paralelo)

Reusar `PLANS` de `lib/plans.ts` para nombre/precio/maxStudents en vez de duplicar el array
inline que ya existe en el archivo actual — evita que el pricing de la landing se desincronice
si `lib/plans.ts` cambia. `PLANS.starter/pro/elite` ya tiene `name`, `price`, `maxStudents`.
Ojo: `PLANS` no tiene la lista de features por plan (esas son iguales entre los 3 planes hoy en
la landing) — esa lista de features se mantiene hardcodeada en la landing como está ahora.

## Accesibilidad

- Jerarquía de headings: un solo `<h1>` (hero), `<h2>` por sección (features, cómo funciona,
  precios, CTA final), sin saltar niveles.
- Todos los botones/links de acción con texto descriptivo (ya cumplido: "Unirme a la beta
  gratuita", no "Click acá").
- Los CTA "Disponible próximamente" (no clickeables) deben ser `<div>`/`<span>`, no `<button>`
  ni `<a>` deshabilitado — evita que lectores de pantalla los anuncien como controles
  interactivos rotos. Agregar `aria-hidden` no corresponde (el texto sí debe leerse); alcanza
  con no usar un elemento interactivo.
- Contraste: mantener los mismos pares de color ya usados en el archivo actual (`#534AB7`
  sobre blanco/`#F5F3EE`, blanco sobre `#534AB7`), ya validados visualmente en producción.
- Iconos SVG decorativos ya usan `fill="none"`/`stroke` sin rol; no requieren `aria-label`
  porque el texto adyacente ya describe la feature.
- Todas las imágenes/mockups son divs con CSS, no `<img>` — no aplica `alt`.

## Responsive

Mismos breakpoints que el resto de la página actual (Tailwind `sm:` como único breakpoint
usado, mobile-first):
- Mobile (`<640px`, default): todo en una columna — hero centrado, features 1 columna, pricing
  1 columna, "cómo funciona" (nueva) apilada: bloque entrenador (4 pasos) primero, bloque
  alumno (3 pasos, panel compacto) después, sin el `border-l` divisor (no aplica en una sola
  columna).
- `sm:` (≥640px): features `grid-cols-3`, pricing `grid-cols-3` (ya así), "cómo funciona" en
  `sm:grid-cols-5` asimétrico (`sm:col-span-3` entrenador / `sm:col-span-2` alumno) con
  divisor vertical — ver "Layout de 'Cómo funciona'" para el detalle completo.
- No se introduce ningún breakpoint `md:`/`lg:` nuevo — la página actual no los usa y no hay
  motivo para romper ese patrón.

## Tech Stack / Convenciones

- Next.js 14 App Router, Server Component (como ya es — no necesita `"use client"`, no hay
  estado ni interactividad más allá de `<Link>`).
- Tailwind CSS + estilos inline puntuales para gradientes/colores de marca (mismo patrón mixto
  que ya usa el archivo).
- Color de marca `#534AB7` (púrpura) — es la paleta real y establecida del proyecto (botones,
  badges, logo en toda la app). No aplica la advertencia genérica de "evitar púrpura" de
  `frontend-ui-engineering`.
- Fondo general: `#F5F3EE` (ya usado). El degradado `linear-gradient(135deg, #F5F3EE 0%,
  #DDD9D0 50%, #C4BFB4 100%)` de `CLAUDE.md` es para pantallas tipo login/registro — la landing
  actual usa `#F5F3EE` sólido, no ese degradado. No lo introduzco acá salvo que se pida
  explícitamente (son estilos de pantalla distintos).

## Metadata (SEO / preview al compartir el link)

`app/page.tsx` hoy no exporta `metadata` — la vista previa al compartir `/` (WhatsApp, Slack,
Twitter/X, etc.) cae al fallback de `app/layout.tsx` (a revisar si existe uno genérico; si no
hay ninguno, hoy no muestra nada útil). Se agrega un `export const metadata: Metadata` en
`app/page.tsx` (Server Component, no requiere cambios de arquitectura):

- `title`: `"TrackFit Pro — Entrená a tus alumnos, todo en un solo lugar"`
- `description`: `"Gestioná alumnos, asigná rutinas, revisá videos y seguí el progreso — gratis durante la beta. Sin tarjeta de crédito."`
- `openGraph`: `title`/`description` iguales a los de arriba, `type: "website"`, `url` (si
  `NEXT_PUBLIC_APP_URL` está disponible como env var — ya se usa para Mercado Pago según
  `CLAUDE.md`, así que reusarla en vez de hardcodear el dominio)
- No se genera una imagen OG nueva (`og:image`) en este spec — pediría un asset de diseño que
  no existe hoy. Si no hay imagen, se omite `images` en `openGraph` y las plataformas usan su
  fallback genérico (favicon o nada). Se deja como "Open Question" si el dueño del producto
  quiere proveer una imagen luego.
- `twitter`: `card: "summary_large_image"` solo si se termina agregando imagen; si no hay
  imagen, `card: "summary"`.

## Boundaries

- **Siempre:** mantener el guard `redirect("/dashboard")` para usuarios con sesión; usar
  `PLANS` de `lib/plans.ts` como fuente de precios (no hardcodear un array paralelo); un solo
  CTA accionable por sección salvo navbar.
- **Preguntar antes:** si hace falta tocar `lib/plans.ts` (no debería — este spec es solo
  landing) o si aparece la necesidad de un componente compartido nuevo fuera de
  `app/page.tsx`.
- **Nunca:** mencionar precios de cobro activo en hero/CTA final; hacer clickeable el CTA de
  "Disponible próximamente" de pricing; usar Server Actions ni llamadas a Supabase más allá
  del `getUser()` ya existente (la página no necesita leer más datos).

## Testing / Verificación

No hay lógica de negocio nueva (es contenido estático + el guard de sesión ya existente, sin
tocar). Verificación manual, no automatizada:
- Visitante sin sesión → ve la landing completa, `/` no redirige.
- Usuario con sesión activa → `/` redirige a `/dashboard` sin flash de la landing (comportamiento
  actual, no debe romperse).
- Revisar en mobile (375px) y desktop (1280px) que ninguna sección rompe layout.
- Confirmar visualmente que ningún texto de la página sugiere cobro activo (grep manual de
  "$", "ARS", "cobra", "pago" en el archivo final para asegurarse de que todo lo que quede sea
  parte de la sección de precios futuros, no del hero/CTA).
- Click en "Unirme a la beta gratuita" / "Crear mi cuenta" → llega a `/register`, completa el
  form con datos de prueba, y confirma que crea la cuenta trainer (redirige a
  `/login?registered=1`) sin pedir ningún dato de invitación. Ya verificado por lectura de
  código antes de este spec (ver sección "Verificación del flujo de `/register`"); repetir
  como click real en el navegador durante testing-qa, no solo por lectura de código.
- Compartir la URL de `/` en algo que renderice preview (ej. pegar el link en un chat) y
  confirmar que title/description/OG aparecen — o al menos inspeccionar el `<head>` renderizado
  con devtools si no hay forma rápida de probar el preview real.

## Success Criteria

- [ ] `/` sin sesión muestra: navbar, hero (sin precio), mockup, features, cómo funciona
      (nueva), pricing con badge de beta + CTAs "Disponible próximamente" no clickeables, CTA
      final de beta, footer.
- [ ] `/` con sesión activa sigue redirigiendo a `/dashboard` sin cambios de comportamiento.
- [ ] Precios de pricing vienen de `lib/plans.ts`, no de un array duplicado.
- [ ] Ningún texto fuera de la sección de pricing menciona un monto en pesos.
- [ ] Un solo `<h1>`, headings jerárquicos correctos, CTAs no clickeables no son elementos
      interactivos.
- [ ] Responsive verificado en mobile y desktop (breakpoint `sm:` únicamente, sin `md:`/`lg:`
      nuevos).
- [ ] `/register` verificado como autoregistro real de trainer sin invitación (confirmado por
      lectura de código; repetir con click real en testing-qa).
- [ ] `app/page.tsx` exporta `metadata` con `title`, `description` y `openGraph` mínimos.

## Open Questions

Resueltas por el dueño del producto:
1. ~~Mockup del dashboard~~ → se mantiene. Confirmado.
2. ~~CTA de pricing no clickeable~~ → confirmado tal cual el planteo original.
3. ~~Copy de "Cómo funciona"~~ → recibido y confirmado por el dueño del producto. Copy final
   ya incorporado en la sección "Copy real" (4 pasos entrenador / 3 pasos alumno).

Nuevas, sin resolver:
4. ¿Hay `app/layout.tsx` con metadata genérica hoy? Si ya exporta algo (title template, etc.),
   el `metadata` de `app/page.tsx` debe complementarlo, no chocar. Se revisa al pasar a plan,
   no bloquea el spec.
5. ¿Se va a proveer una imagen para `og:image` en algún momento, o queda sin imagen de forma
   permanente? No bloquea — sin imagen es un resultado válido, solo un preview menos vistoso.
