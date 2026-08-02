# Spec: Rediseño del Hero — fondo oscuro, tipografía condensada, movimiento continuo

## Estado
✅ Revisado y aprobado por el usuario. Decisiones cerradas: acento coral (`#FF7A45`), navbar
sin tocar (opción A), corte duro Hero→Mockup sin viñeta + degradado viejo eliminado (causa
raíz, verificado con medición real), título sin cambios ("Tu plataforma de entrenamiento
personal", opción A). Listo para pasar a plan/tasks.

## Contexto

Dirección visual nueva para el Hero, validada en concepto (mockup) con el dueño del producto,
reemplazando el tratamiento actual (claro, degradado sutil, blobs al 18% — ver
`specs/landing-hero-motion.md`, implementado). Esta tarea reemplaza ese tratamiento por uno
oscuro con tipografía condensada tipo marcador deportivo y movimiento continuo.

**Antes de escribir este spec, construí y probé un prototipo real** (no solo maquetado en
teoría) en una ruta temporal no enlazada (`app/auth/hero-lab-test/`, pública para poder
navegarla sin sesión — ver "Nota técnica sobre la ruta de prueba" más abajo) con 3 variantes de
color de acento renderizadas una debajo de la otra, usando el pipeline real de Next.js/Tailwind
del proyecto — mismo criterio que se usó para verificar el glifo `″` en el PDF, no asumir sin
mirar.

## Objetivo

El Hero comunica "esto es una herramienta de seguimiento en tiempo real, seria y con energía"
— fondo oscuro, tipografía de impacto, una línea de pulso animada que conecta visualmente con
la idea de monitoreo continuo, y un acento de color que se combina con el violeta de marca sin
competir con él. Alcance limitado a la sección Hero — Features, Cómo funciona, Pricing, CTA
final y el resto de la página quedan sin tocar, mismo límite que la tarea anterior.

**Éxito** = el Hero se ve y se siente distinto (más energía, más "producto real de
seguimiento"), la tipografía nueva renderiza correctamente todo el español (tildes, ñ, ¿/¡) sin
asumirlo, el color de acento elegido está probado visualmente (no solo en teoría), y el
movimiento continuo no depende de JS si se puede evitar (se pudo).

## Nota técnica sobre la ruta de prueba

`app/auth/hero-lab-test/page.tsx` es el prototipo que generó la evidencia de este spec.
Quedó bajo el prefijo `/auth/` a propósito: el `middleware.ts` del proyecto solo permite
navegación pública en `/`, `/login`, `/register` y `/auth/*` — en vez de tocar `middleware.ts`
(archivo compartido, sensible, fuera del alcance de esta tarea) para una ruta descartable, la
ubiqué donde ya era pública sin modificar nada de seguridad. **No está commiteado** (`git
status` lo muestra como `??`, sin trackear) y **se borra antes de implementar el resultado
final** — no es código de producción, es el harness que generó las capturas de abajo. Si se
quiere volver a mirar en vivo antes de aprobar, la ruta sigue disponible tal cual hasta que se
borre.

## Fondo oscuro

`#14121B` (el tono sugerido) — verificado, no asumido:

- Texto claro `#F5F3EE` sobre `#14121B` → contraste **17.6:1** (WCAG AAA de sobra, muy por
  encima del 4.5:1 mínimo).
- Es un violeta-carbón muy oscuro (no negro puro), coherente con `#534AB7` de marca — se
  mezclan bien porque comparten la misma familia de tono en vez de ser un negro neutro sin
  relación con la paleta.

## Tipografía — Bebas Neue (título) + Oswald (cuerpo), verificado con captura real

**Título (`<h1>`): Bebas Neue.** Cargada vía `next/font/google` con `subsets: ["latin",
"latin-ext"]` — el subset `latin-ext` es justamente el que cubre tildes/ñ/¿/¡ del español (el
subset `latin` solo no los cubre). `next/font/google` la aceptó sin error de build, lo que ya
es una señal positiva (si el subset no existiera para esa familia, fallaría en build time, no
en runtime — mejor que un fallo silencioso).

**Verificación real (no asumida), con texto neutro — corregido en revisión:** la primera
versión de esta prueba usó una frase inventada como texto de prueba de glifos que terminó
mencionando "nutrición" — una función que TrackFit Pro no tiene — y que nunca fue aprobada
como copy. Fue un error real, no un detalle menor: mezclé una cadena pensada solo para forzar
caracteres especiales con algo que terminó pareciendo una propuesta de título. Se corrigió así:

- **Prueba de glifos, separada y explícitamente marcada como no-copy:** cadena neutra
  `"ÁÉÍÓÚ — ¿AÑO NUEVO? ¡SÍ, SEÑOR! ÑOÑO"` — no afirma nada sobre el producto, solo fuerza
  tildes/ñ/¿/¡. Renderizada en un bloque aparte, con una etiqueta explícita arriba ("PRUEBA DE
  COBERTURA DE GLIFOS — texto neutro, no es copy de producto") para que no se pueda confundir
  con una propuesta de contenido.
- **Preview real del Hero:** usa el título ya aprobado y en producción, `"Tu plataforma de
  entrenamiento personal"` (idéntico a `app/page.tsx` línea 100 hoy), sin parafrasear.

**Saqué captura real del navegador** de ambos bloques (no solo lectura del DOM — el texto
puede estar bien en el DOM y aun así no tener glifo en la fuente, exactamente el mismo tipo de
gotcha que el de `″` en el PDF) — ver `specs/hero-redesign-accent-comparison.png`. Resultado:
los caracteres acentuados y la ñ se ven con el mismo trazo/peso que el resto — **no hay caída a
fuente de respaldo ni glifo faltante ("tofu box")**. Bebas Neue cubre el español correctamente
en la versión que sirve Google Fonts hoy.

**Cuerpo (subcopy del Hero): Oswald**, mismo mecanismo (`next/font/google`, `latin` +
`latin-ext`) — condensada pero legible en texto corrido, mismo criterio deportivo/marcador sin
sacrificar lectura del párrafo. Usa el subcopy ya aprobado y en producción (`"Gestioná a tus
alumnos, asigná rutinas, revisá videos y seguí el progreso de cada uno — todo desde un solo
lugar."`), sin texto nuevo. También renderizó sin problemas de glifo en la misma captura.

## Título del Hero — copy, no diseño

Este spec **no propone cambiar el título**. El copy del Hero (`<h1>` y subcopy) es contenido,
no algo que se decide en una tarea de diseño visual — mismo criterio ya establecido en
`specs/landing-page.md`. Dos opciones, ninguna decidida acá:

- **Opción A — mantener el título actual, sin cambios:** `"Tu plataforma de entrenamiento
  personal"` (el que está hoy en producción). Es lo que se usó en las 3 variantes de color de
  `specs/hero-redesign-accent-comparison.png` — es el único texto con el que se puede evaluar
  el rediseño visual sin inventar copy.
- **Opción B — título nuevo, propuesta sin confirmar:** `"Cero planillas. Todo progreso."`,
  mencionado como el que sí se validó en el mockup conceptual original. Lo incluí como **cuarto
  bloque de la misma captura, marcado explícitamente "TÍTULO PROPUESTA — NO CONFIRMADO"** en el
  badge de esa variante — para que se pueda evaluar cómo se ve con la tipografía condensada sin
  que se confunda con una decisión ya tomada. Es más corto y contundente, se lee bien en Bebas
  Neue (menos wrapping que el título actual, que ocupa 2 líneas completas en mobile/tablet).

**No hay recomendación de mi parte entre A y B** — es una decisión de copy/producto, no
técnica. Ver Open Questions.

**Self-hosted, no runtime request a Google:** `next/font/google` descarga y sirve la fuente
desde el propio dominio en build time — no hay `<link>` a `fonts.googleapis.com` en el HTML
final, evita el request externo en cada carga (mejor performance, sin dependencia de red de
terceros en producción).

**Por qué esto es una decisión nueva, no solo reutilizar algo existente:** hoy la UI de la app
no usa ninguna Google Font — `body` usa system fonts (`-apple-system, BlinkMacSystemFont,
"Segoe UI"...`), e Inter solo se usa para el PDF export (`public/fonts/`, no para la web). Esta
es la primera vez que se carga una Google Font para texto visible en el navegador. Alcance
acotado: solo el Hero usa Bebas Neue/Oswald, no se cambia la tipografía del resto de la app.

## Movimiento continuo — CSS puro, sin client component

**Restricción técnica del pedido, resuelta:** igual que en `specs/landing-hero-motion.md`
(reveal de entrada), el movimiento continuo **no necesita JS** — se logra con `@keyframes` +
`animation: ... infinite` de CSS puro. Verificado en el prototipo con `getComputedStyle` real:
`animationIterationCount: "infinite"` tanto en la línea de pulso como en los blobs, sin ningún
timer de JS corriendo. La página sigue siendo 100% Server Component.

**Línea de pulso (EKG):** un `<svg>` con una `<polyline>` en zigzag (forma de latido, no una
onda genérica) — se dibuja en loop vía `stroke-dasharray`/`stroke-dashoffset` animado
(`animation: ekgDraw 3.5s linear infinite`), efecto de "trazo viajando" de izquierda a derecha,
como un monitor real. Color: `var(--accent)` (ver más abajo) — es el elemento que más
literalmente conecta con "seguimiento en tiempo real", tal como se pidió, no una animación
decorativa genérica. Ubicación: entre el badge y el `<h1>`, como una franja de "señal" antes
del título.

**Blobs flotantes:** se mantiene el concepto de blobs de la tarea anterior (formas blureadas de
color de marca), pero ahora con movimiento continuo (`floatBlob 8s/10s ease-in-out infinite`,
traslación + escala sutil) en vez de estáticos — y con opacidad más alta (`0.25–0.35` en vez
del `0.16–0.18` de la versión clara): sobre fondo oscuro el mismo blur admite más saturación
antes de afectar la legibilidad del texto, confirmado visualmente en la captura (no se ve
"quemado" ni compite con el texto). Dos blobs: uno en violeta de marca (`#534AB7`), uno en el
color de acento (`var(--accent)`) — mismo principio de "marca + acento combinados" que pide el
brief, no solo el acento solo.

**`prefers-reduced-motion`:** ambos loops (línea + blobs) quedan gateados bajo `@media
(prefers-reduced-motion: no-preference)`, mismo patrón que `.animate-hero-reveal` de la tarea
anterior — más importante acá que antes, porque esto es movimiento *continuo* (no solo de
entrada), con más potencial de molestar a alguien sensible al movimiento. Con `reduce`: la
línea queda dibujada completa y estática (no oculta — sigue aportando la idea visual sin
moverse), los blobs quedan fijos sin flotar.

**Reveal de entrada (heredado, se mantiene):** el fade+slide-up en cascada de
`.animate-hero-reveal` (badge → h1 → subcopy → CTA → texto helper) de la tarea anterior sigue
aplicando — es una animación de entrada (una sola vez), no compite con el movimiento continuo
(loop), son dos mecanismos independientes y compatibles.

## Micro-interacción del botón — verificado con captura (antes y durante hover)

El CTA principal, en hover: `translateY(-3px) scale(1.03)` + `box-shadow` con el color de
acento (`0 12px 30px -8px var(--accent)`) + `filter: brightness(1.08)`, con `transition: 200ms
ease` en todas las propiedades. Confirmado visualmente en el prototipo: el botón se levanta y
gana un resplandor sutil del color de acento al pasar el mouse — no es solo un cambio de color
plano. `prefers-reduced-motion` no lo gatea (es una micro-interacción disparada por el usuario,
no movimiento automático/ambiental — mismo criterio que usa la mayoría de las guías de
accesibilidad para distinguir "autoplay molesto" de "feedback de hover pedido por el usuario").

## Color de acento — prueba real, no asumida

Implementado como variable CSS (`--accent`) en el contenedor del Hero — cambiarlo es una
línea. Se probaron 3 valores reales, con captura completa de las 3 variantes lado a lado
(`specs/hero-redesign-accent-comparison.png`, generada con Chrome headless contra el
prototipo real corriendo en el dev server — el Browser pane interactivo dejó de compositar a
mitad de sesión, así que la captura final se generó por esa vía en lugar de la del pane, pero
es el mismo renderizado real del navegador, no una simulación) + cálculo de contraste WCAG:

| Variante | Hex | Texto oscuro sobre botón (contraste) | Acento vs. fondo `#14121B` | Acento vs. violeta de marca `#534AB7` | Evidencia |
|---|---|---|---|---|---|
| **Coral** | `#FF7A45` | **7.17:1** (AAA) | 7.17:1 | 2.68 | ✅ Captura completa |
| Celeste | `#38BDF8` | 8.66:1 (AAA) | 8.66:1 | 3.23 | ✅ Captura completa |
| Magenta | `#E84393` | 5.00:1 (AA) | 5.00:1 | **1.87** | ✅ Captura completa |

**Recomendación: coral (`#FF7A45`).** Confirmado con la captura completa de las 3: buen
contraste contra el fondo oscuro, se lee con energía (coincide con el brief), y en los blobs
blureados el naranja se distingue con claridad del violeta de marca en la esquina opuesta —
dos formas de color reconocibles, no una mancha única. La descartada explícitamente antes
(verde lima) no se volvió a probar — no hay motivo para reabrirla.

**Celeste** tiene el mejor contraste numérico de las tres y en la captura también se ve
prolijo — pero conceptualmente es una combinación más fría/calma (azul + violeta, análogos),
contradice el pedido explícito de "acento energético". La descarto como primera opción por
eso, no por un problema técnico o visual.

**Magenta confirmado como la más floja de las tres, ahora con evidencia visual y no solo
cálculo:** en la captura, el blob de acento (esquina inferior izquierda) y el blob violeta de
marca (esquina superior derecha) se ven notablemente fundidos entre sí — mucho menos
diferenciados que en la variante coral, donde ambos blobs se leen como dos formas de color
distintas. Coincide exactamente con lo que anticipaba el número de contraste más bajo
(1.87). La recomiendo descartar.

## Transición Hero → Mockup (borde duro, a propósito — no es el mismo problema que la vez pasada)

En `specs/landing-hero-motion.md` se evitó a propósito cualquier salto de color porque las dos
áreas en cuestión (navbar + Hero + inicio del mockup) eran todas parte del mismo fondo claro
continuo de la página — un salto ahí se hubiera leído como error. **Acá es la situación
opuesta:** el Hero pasa a ser una franja intencionalmente distinta (oscura) del resto de la
página (clara) — un corte limpio entre ambas no es un bug, es la señal correcta de "esta
sección es otra cosa", el mismo patrón que usan un montón de landings con hero oscuro seguido
de contenido claro. No se propone ningún degradado de transición acá — sería remar contra el
propio objetivo de que el Hero se sienta como un quiebre.

**Corrección tras medir de verdad — la asunción de "queda inerte" era incorrecta.** La primera
versión de este spec asumía sin medir que el Hero nuevo, al ser opaco, iba a tapar todo el
tramo donde el degradado viejo importa. Falso: medí la altura real del Hero nuevo (con su
contenido final — título aprobado, tipografía Bebas Neue/Oswald, badge, línea EKG, botón,
texto helper) contra el punto donde el degradado se aplana del todo (~910px, ver
`specs/landing-hero-motion.md`), en los 4 breakpoints de siempre:

| Viewport | Fin real del Hero nuevo (y, desde el tope de la página) | ¿Antes de los 910px? |
|---|---|---|
| 375px | 669px | Sí |
| 768px | 612px | Sí |
| 1024px | 612px | Sí |
| 1280px | 612px | Sí |

**El Hero nuevo termina entre 250 y 300px antes de que el degradado viejo llegue a estar
100% plano.** Justo debajo del corte duro del Hero, lo que se ve no es `#F5F3EE` puro sino un
punto intermedio del degradado (todavía entre el stop del 30% y el del 65%). Medí el color
real en ese punto exacto (con canvas, muestreando el mismo gradiente que usa la página, no a
mano): **`#f3f1f1`/`#f4f2f1` contra la base `#F5F3EE`** — una diferencia real de ~4 unidades
RGB (distancia euclídea en RGB de 3.3–4.1 sobre una escala de 0–441). Es chico, no se lee como
un salto duro de color — pero no es cero, y ya una vez un "esto no se nota" sin medir resultó
mal.

**Decisión: eliminar el degradado del `<div>` raíz, no extender el fondo oscuro del Hero.**
El degradado existía únicamente para cubrir la transición de un Hero *claro* que ya no existe
en este rediseño — con el Hero nuevo aportando toda la presencia visual por sí mismo (fondo
oscuro, línea EKG, blobs, acento), el degradado no cumple ningún propósito, ni siquiera parcial
(el residuo de ~4 unidades RGB no es una "función" que valga la pena preservar). Estirar el
fondo oscuro del Hero más allá de su contenido real para "ganarle" al punto de aplanado sería
peor: una sección visualmente más alta que su propio contenido, solo para esquivar un
degradado que no debería seguir ahí. Se elimina la causa en la raíz:

```tsx
// Antes (wrapper raíz, de la tarea de landing-hero-motion):
style={{
  backgroundColor: "#F5F3EE",
  backgroundImage: "linear-gradient(180deg, #F1EFFA 0%, #F3F1F4 30%, #F5F3EE 65%, #F5F3EE 100%)",
  backgroundSize: "100% 1400px",
  backgroundRepeat: "no-repeat",
  colorScheme: "light",
}}

// Después:
style={{ backgroundColor: "#F5F3EE", colorScheme: "light" }}
```

**Esto sí toca código fuera de la sección Hero en sí** (el `<div>` raíz de la página) — mismo
tipo de excepción explícita que ya se hizo en `specs/landing-hero-motion.md` para agregar el
degradado (ahí también se tocó el wrapper, no solo el Hero, con la misma justificación: es
donde vive el fondo compartido). Retirarlo ahora que perdió su propósito es la contraparte
lógica de esa misma excepción, no una nueva.

## Navbar sobre el Hero oscuro — decisión a confirmar (afecta código fuera del Hero)

La navbar es `sticky`, con `background: rgba(245,243,238,0.85)` + `backdrop-filter: blur` —
pensada para un fondo claro detrás. Con el Hero ahora oscuro, lo que queda detrás de la navbar
(mientras estás arriba de la página) es `#14121B`, no más el degradado claro — la navbar se ve
como una píldora clara y esmerilada flotando sobre un fondo oscuro. **Esto es un patrón visual
válido y común** (barra de navegación clara flotando sobre un hero oscuro es un patrón
establecido en muchos sitios), no necesariamente un defecto — pero es una decisión de diseño
real, no algo que deba asumir en silencio, y **toca código de la navbar, que técnicamente está
fuera de la sección Hero** (aunque es lo que se ve pegado arriba de ella todo el tiempo).

Dos caminos:
- **(A) No tocar la navbar** — se queda con su estilo claro actual, ahora leído como "píldora
  clara sobre hero oscuro". Cero cambios fuera del límite de la tarea, el patrón es válido tal
  cual. Es lo que recomiendo si el criterio es "Hero-only significa Hero-only, literal".
- **(B) Navbar dinámica** — cambia de tinte según el scroll (oscura sobre el Hero, clara
  después) vía `IntersectionObserver`/scroll listener. Técnicamente correcto pero es la primera
  pieza de JS/client component real de todo este trabajo de landing, y toca un archivo
  compartido (la navbar aparece en todas las secciones) — scope real, no un ajuste menor.

**Recomendación: (A).** No veo una razón fuerte para sumar JS y tocar código compartido por una
mejora estética que el patrón (A) ya resuelve de forma válida — pero lo dejo como pregunta
abierta explícita porque es una decisión de diseño real, no algo obvio.

## Accesibilidad

- Contraste texto claro (`#F5F3EE`) sobre fondo oscuro (`#14121B`): 17.6:1, muy por encima de
  AA/AAA.
- Contraste del texto del botón sobre cada variante de acento: coral 7.17:1, celeste 8.66:1,
  magenta 5.00:1 — las 3 pasan AA (≥4.5:1) para texto normal.
- `prefers-reduced-motion: reduce` desactiva loops continuos (línea + blobs), deja estados
  finales estáticos visibles (no ocultos) — más importante acá que en la tarea anterior por
  tratarse de movimiento continuo, no solo de entrada.
- Micro-interacción de hover del botón no depende de motion preference (disparada por el
  usuario, no automática).
- SVG de la línea de pulso y blobs con `aria-hidden="true"` — decorativos.
- Jerarquía de heading sin cambios (`<h1>` sigue siendo `<h1>`, solo cambia tipografía/color).

## Responsive

A verificar en la fase de implementación en 375/768/1024/1280px (mismo set que tareas
anteriores): tamaño de la tipografía condensada en mobile (Bebas Neue es ancha en mayúsculas,
puede necesitar `text-4xl`/`text-5xl` con más cuidado que una fuente no condensada para no
partir mal las líneas), posición de blobs y línea de pulso sin causar scroll horizontal.

## Tech Stack / Convenciones

- Next.js 14 App Router — Hero sigue sin necesitar `"use client"` (todo CSS puro).
- `next/font/google` (Bebas_Neue, Oswald) — primera vez que se usa en el proyecto para texto
  de UI (ver justificación arriba). No requiere instalar ningún paquete nuevo (viene con
  Next.js).
- Variable CSS `--accent` en el contenedor del Hero — swap de color en una línea, sin tocar
  markup.
- Cambios en 2 archivos cuando se implemente: `app/page.tsx` (Hero **+ el `background` del
  `<div>` raíz, que pasa a flat `#F5F3EE` sin degradado — ver "Transición Hero → Mockup"**) y
  `app/globals.css` (nuevos `@keyframes` para EKG/blob, junto a los ya existentes de la tarea
  anterior).

## Testing / Verificación

- `npx tsc --noEmit` y `npm run build` limpios (confirma que `next/font/google` compila bien
  con los subsets pedidos).
- Verificación de `prefers-reduced-motion: reduce` — loops se detienen, estado final visible.
- Responsive 375/768/1024/1280px.
- Confirmar que la sección Hero sigue sin `"use client"`.
- Después de quitar el degradado del `<div>` raíz: confirmar visualmente (o con el mismo
  método de muestreo de color por canvas usado en esta revisión) que no queda ningún resto de
  tinte entre el fin del Hero y el resto de la página — debe ser `#F5F3EE` flat inmediatamente
  después del corte duro, sin excepción.
- Borrar `app/auth/hero-lab-test/` antes de dar la tarea por cerrada (no es código de
  producción).

## Boundaries

- **Siempre:** movimiento continuo en CSS puro (ya confirmado, no requiere JS); acento como
  variable CSS (`#FF7A45`, coral, ya confirmado); `--accent` verificado con captura antes de
  fijar el valor final (ya hecho); medir — no asumir — cualquier interacción entre el fondo del
  Hero y fondos vecinos antes de dar por buena una transición; borrar la ruta de prueba antes
  del merge.
- **Preguntar antes:** cualquier ajuste de tamaño de fuente condensada que rompa el layout en
  mobile.
- **Nunca:** tocar `middleware.ts`; tocar Features/Cómo funciona/Pricing/CTA final/footer;
  dejar la ruta de prueba commiteada; dejar código de fondo "por si acaso" cuando ya se
  confirmó que no cumple ningún propósito visual (ver degradado retirado).

## Success Criteria

- [ ] Hero con fondo `#14121B`, tipografía Bebas Neue (título) + Oswald (subcopy), ambas
  verificadas con captura real de glifos en español.
- [ ] Línea de pulso EKG animada en loop + blobs flotantes en loop, ambos en CSS puro
  (`animation-iteration-count: infinite`, sin JS).
- [ ] Botón principal con micro-interacción de hover real (lift + glow + brightness), no solo
  cambio de color.
- [ ] Color de acento implementado como variable CSS, fijado en coral (`#FF7A45`) — confirmado
  con evidencia visual completa de las 3 variantes.
- [ ] `prefers-reduced-motion: reduce` detiene los loops continuos.
- [ ] Degradado del `<div>` raíz (de `specs/landing-hero-motion.md`) eliminado — fondo raíz
  vuelve a `backgroundColor: "#F5F3EE"` flat, sin `backgroundImage`.
- [ ] Verificado (no asumido) que no queda ningún resto de tinte perceptible entre el fin del
  Hero y el resto de la página, en los 4 breakpoints.
- [ ] Navbar sin cambios de código (opción A confirmada).
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] `app/auth/hero-lab-test/` borrado antes de cerrar la tarea.

## Open Questions

Resueltas:
1. ~~Acento final~~ → confirmado: coral (`#FF7A45`), evidencia completa de las 3 variantes.
2. ~~Navbar sobre Hero oscuro~~ → confirmado: opción (A), sin tocar el código de la navbar.
3. ~~Borde duro Hero→Mockup, ¿viñeta o no?~~ → confirmado: sin viñeta. Pero al medir en serio
   (pedido explícito antes de cerrar esto) apareció un problema real distinto al que se estaba
   preguntando — no una costura dura, sino un resto de ~4 unidades RGB del degradado viejo
   filtrándose entre el fin del Hero y el resto de la página (ver "Transición Hero → Mockup").
   Se resuelve eliminando el degradado (causa), no con viñeta (maquillaje) — exactamente el
   criterio que se pidió aplicar.

Pendiente, no es mía — de producto:
4. **Título:** ¿opción A (mantener "Tu plataforma de entrenamiento personal") u opción B
   (nueva propuesta "Cero planillas. Todo progreso.", sin confirmar)? Ver sección "Título del
   Hero — copy, no diseño". Única decisión que falta para pasar a plan.
