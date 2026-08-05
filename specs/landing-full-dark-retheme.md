# Spec: Retheme oscuro de toda la landing (`app/page.tsx`)

## Estado
✅ Revisado y aprobado por el usuario. Open Questions resueltas: (1) tipografía condensada
queda exclusiva del Hero; (2) `.btn-glow-hover` en el CTA final se evalúa visualmente en su
propio checkpoint, sin forzarlo si no se nota bien sobre botón blanco; (3) orden de checkpoints
confirmado. Listo para pasar a plan/tasks.

## Contexto

`specs/landing-hero-redesign-dark.md` (implementado) puso solo el Hero en oscuro, dejando el
resto de la página en `#F5F3EE` claro. El dueño del producto lo vio como "una isla
desconectada" — el patrón real de diseño SaaS destacado en 2026 no es hero-oscuro-aislado, es
oscuro de punta a punta con un único acento consistente (Linear, Raycast, Cursor). Mockup de
página completa ya validado visualmente ("MUCHO MEJOR").

**Esta tarea supera a `specs/landing-hero-redesign-dark.md`** — no se construye incrementalmente
sobre ella, se reemplaza el enfoque de "isla oscura" por dark de punta a punta. El trabajo ya
hecho en el Hero (Bebas Neue/Oswald, línea EKG, blobs, `--accent`, reveal en cascada,
`next/font/google`) **se conserva tal cual** — sigue siendo válido, es la base sobre la que se
extiende el resto de la página, no algo que se descarta.

**Copy: cero cambios.** Todo el texto de `specs/landing-page.md` y `specs/landing-why-trackfit.md`
queda idéntico — títulos, subcopys, los 4 bloques de "Por qué TrackFit Pro", los 7 pasos de
"Cómo funciona" (4 entrenador + 3 alumno, asimetría incluida, no se simplifica). Esta es una
tarea de re-tematizado visual, no de contenido.

## Objetivo

Página completa (Navbar → Hero → Mockup → Por qué TrackFit Pro → Features → Cómo funciona →
Pricing → CTA final → Footer) en fondo oscuro consistente, sin volver a claro en ningún punto
del scroll, con un único acento de marca (violeta) en variación de intensidad — no un segundo
color. Éxito = el scroll completo se siente como *una* página, no como secciones pegoteadas de
paletas distintas; contraste de texto verificado (no asumido) en cada combinación nueva.

## Decisiones transversales (aplican a toda la página, no a una sección)

### Paleta base

- **Fondo alternado por sección** (respiración sin volver a claro):
  - `#0D0C14` — Hero, Por qué TrackFit Pro, Cómo funciona, CTA final.
  - `#100E18` — Mockup, Features, Pricing, Footer.
  - Son tonos casi idénticos a propósito (diferencia deliberadamente sutil, no dos fondos que
    compitan) — la alternancia dijo "hay una siguiente sección" sin gritarlo.
- **Texto primario:** `#F5F3EE` (mismo blanco cálido ya usado en el Hero, no se inventa un
  blanco nuevo).
- **Texto secundario/muted:** `rgba(245,243,238,0.6)` — contraste real verificado (no asumido):
  compuesto sobre `#0D0C14` da **~6.7:1**, sobre AA (4.5:1) con margen. Texto primario sobre
  `#0D0C14`: **~17.4:1**.
- **Superficie de card:** `rgba(255,255,255,0.05)` de fondo + `border: 1px solid
  rgba(255,255,255,0.08)` — mismo valor que ya usan los tokens `--card-bg`/`--card-border` en
  modo oscuro del dashboard (`app/globals.css`), reusando el mismo lenguaje visual de "vidrio
  sobre oscuro" que el resto de la app ya tiene, sin reinventar un tratamiento nuevo.
- **Acento:** `#534AB7` (violeta de marca, sin cambios) para elementos sólidos (círculos
  numerados, chips), y `#8B7FFF` como variante brillante para hover/glow/highlights — nunca un
  segundo color (coral queda descartado, confirmado).

### Decisión explícita: no se usa la clase `.dark` del dashboard

`app/globals.css` ya tiene un sistema de variables para modo oscuro (`.dark { --card-bg: ...;
--text-primary: ...; }`), pensado para el dashboard con toggle de usuario. `CLAUDE.md` documenta
a propósito: *"Dark mode only applies inside the dashboard — public pages (landing, login,
register) are always light"*, reforzado por el script anti-flash en `app/layout.tsx` que solo
agrega `dark` a `<html>` si `pathname` empieza con `/dashboard`.

**No se agrega `className="dark"` en ningún lado de `app/page.tsx`** — ni siquiera de forma
acotada al wrapper de la landing (que técnicamente no rompería nada, ya que `.dark .clase`
requiere un ancestro con esa clase y `<html>` nunca la tendría fuera de `/dashboard`). Se elige
no hacerlo por una razón distinta a la técnica: mezclar el mecanismo de "modo oscuro
togglable del dashboard" con "la landing es oscura siempre, sin toggle" son dos conceptos
distintos — usar el mismo mecanismo para los dos generaría confusión futura (¿esto es dark-mode
del dashboard reusado, o el tema fijo de la landing?) y acoplaría dos sistemas que conviene
mantener independientes. Se reusan los mismos **valores** (`rgba(255,255,255,0.05)`,
`rgba(255,255,255,0.08)`, etc.) escritos explícitos en `style={{}}`, igual que el resto de esta
página ya viene haciendo desde `specs/landing-page.md` — consistencia de valores, no de
mecanismo.

### Decisión explícita: la tipografía condensada NO se extiende más allá del Hero

El pedido dice "retheming visual completo", pero la lista de "Dirección visual confirmada" solo
habla de paleta/superficies/hover — no menciona tipografía. **Asunción a confirmar:** los `<h2>`
de Features/Cómo funciona/Pricing/CTA final siguen en la fuente del sistema (`font-black`,
como ya están), no pasan a Bebas Neue. Bebas Neue + Oswald quedan exclusivos del `<h1>`/subcopy
del Hero, tal como ya están. Si el mockup validado sí muestra headers condensados en el resto de
la página, avisar antes de implementar — no lo asumo en silencio.

### Botón con hover-glow — clase compartida, no solo la del Hero

`.hero-cta-btn` (de `specs/landing-hero-redesign-dark.md`) se generaliza a una clase reusable
(`.btn-glow-hover`, mismo `transition`/`:hover` — lift + `box-shadow` con `var(--accent)` +
`brightness`) para aplicar también al botón "Empezar gratis" de la navbar y "Crear mi cuenta"
del CTA final, que hoy no tienen hover real. El Hero actualiza su referencia de clase — incluido
en el mismo cambio, no una tarea aparte, porque es un rename/generalización de una línea.

## Sección por sección

### 1. Navbar

- `background: rgba(13,12,20,0.85)` + `backdrop-filter: blur(12px)` (antes
  `rgba(245,243,238,0.85)`), `border-bottom: 0.5px solid rgba(255,255,255,0.08)` (antes
  `rgba(0,0,0,0.06)`).
- Wordmark "TrackFit Pro": `color: #F5F3EE` (antes `text-gray-900`).
- "Iniciar sesión": `rgba(245,243,238,0.65)` → hover `#F5F3EE` (antes grises claros).
- "Empezar gratis": sin cambios de color (sigue `#534AB7` sólido, blanco), gana
  `.btn-glow-hover`.
- Logo "TF" (cuadrado violeta): sin cambios — ya funciona igual sobre cualquier fondo.

### 2. Hero

**Sin cambios respecto a `specs/landing-hero-redesign-dark.md`**, ya implementado y aprobado:
fondo `#14121B` → se homologa a `#0D0C14` (el tono validado en el mockup completo, ligeramente
distinto al `#14121B` de la tarea anterior — diferencia de ~6 unidades por canal, se actualiza
para consistencia con el resto de la página, no es un cambio de dirección). Resto intacto:
Bebas Neue/Oswald, EKG, blobs, badge, CTA con `--accent` (pasa de coral a violeta brillante
`#8B7FFF`, ver "Acento" — el naranja queda descartado en esta dirección, confirmado por el
pedido: "coral descartado"). El botón usa `.btn-glow-hover` (rename de `.hero-cta-btn`).

**Importante:** el `--accent: #FF7A45` (coral) del Hero pasa a `--accent: #8B7FFF` (violeta
brillante) — coherente con "un solo acento" del brief. La línea EKG y el blob secundario, que
usaban `var(--accent)`, automáticamente pasan a violeta sin tocar su propio código.

**Efecto secundario de cambiar la variable, verificado en vez de asumido:** el botón del Hero
usa `background: var(--accent)` con `color: "#14121B"` (texto oscuro) encima — ese par
específico nunca se recalculó al planear el cambio de acento, aunque sí se hizo el mismo
chequeo para la card "Pro" de Pricing. Contraste real de `#14121B` sobre `#8B7FFF`:
luminancia del fondo ≈0.2787, luminancia del texto ≈0.0066, contraste = (0.2787+0.05)/
(0.0066+0.05) ≈ **5.81:1** — pasa AA (4.5:1) con margen. A diferencia del caso de Pricing
(texto **blanco** sobre `#8B7FFF` daba 3.19:1 y fallaba para texto chico), acá el texto ya es
oscuro, no blanco — combinación distinta, resultado distinto. **No se cambia nada en el botón
del Hero**: el código actual (`color: "#14121B"`) sigue siendo correcto con el acento nuevo,
confirmado con número real, no por analogía con el caso de Pricing.

### 3. Mockup de producto

**Cambio de enfoque, no solo de color:** hoy es una card con gradiente propio
(`linear-gradient(135deg, #1A1A1A, #2C2C2A, #1E1E2E)`), un tratamiento aislado. Pasa a usar la
misma superficie que el resto de las cards (`rgba(255,255,255,0.05)` + borde
`rgba(255,255,255,0.08)`), sobre el fondo de sección `#100E18` — deja de ser "una imagen pegada
aparte" y pasa a leerse como parte del mismo sistema visual, tal como pide el brief.
- Barra de navegador (bolitas + URL simulada): sin cambios de estructura, el `border-bottom`
  pasa a `rgba(255,255,255,0.08)` (ya casi no cambia, era prácticamente ese valor).
- Las 4 mini-cards internas (alumnos activos, sesiones, mensajes, videos) mantienen sus colores
  de acento individuales (violeta/verde/rojo/ámbar en 0.3 de opacidad) — son datos de ejemplo
  con su propio código de color, no la paleta principal; se mantienen como están, ya funcionan
  bien sobre oscuro.

### 4. Por qué TrackFit Pro

- Fondo de sección: `#0D0C14`.
- Cards: `rgba(255,255,255,0.05)` + borde `rgba(255,255,255,0.08)` (antes
  `rgba(255,255,255,0.85)` + blur — se retira el `backdropFilter`, ya no cumple función sobre
  un fondo sólido, no blurea nada detrás).
- Chip de ícono circular: sin cambios (`#534AB7` sólido, ya funciona igual sobre cualquier
  fondo).
- Título de card: `#F5F3EE`. Descripción: `rgba(245,243,238,0.6)`.
- Copy: sin cambios (los 4 bloques, bloque 2 ya corregido en `specs/landing-why-trackfit.md`).

### 5. Features

- Fondo de sección: `#100E18`.
- Cards: mismo tratamiento que "Por qué TrackFit Pro" (`rgba(255,255,255,0.05)` +
  `rgba(255,255,255,0.08)`, sin blur).
- Chip de ícono cuadrado: `rgba(83,74,183,0.10)` → `rgba(83,74,183,0.20)` (más presencia sobre
  fondo oscuro; el ícono SVG en sí ya usa `stroke="#534AB7"`, sin cambios).
- **Hover real (pedido explícito):** clase nueva `.feature-card` en `app/globals.css` —
  `transition: transform/background/border-color 200ms ease`, en `:hover`:
  `transform: translateY(-4px)`, `background: rgba(255,255,255,0.08)`, `border-color:
  rgba(139,127,255,0.3)` (se levanta y "cambia de tono", tal cual el pedido).
- Título/desc: `#F5F3EE` / `rgba(245,243,238,0.6)`.

### 6. Cómo funciona

**La asimetría 4 pasos (entrenador) / 3 pasos (alumno) se mantiene exacta** — layout, copy y
proporción `sm:grid-cols-5` (3/5 – 2/5) sin tocar, confirmado que no se simplifica.

- Fondo de sección: `#0D0C14`.
- Círculos numerados: sin cambios (`#534AB7` sólido).
- Línea conectora entre pasos (bloque entrenador): `rgba(83,74,183,0.25)` → `rgba(139,127,255,
  0.35)` (necesita más brillo para verse sobre fondo oscuro; antes contaba con verse tenue
  sobre blanco).
- Panel del bloque alumno: `rgba(83,74,183,0.04)` (casi invisible, pensado para fondo blanco) →
  `rgba(83,74,183,0.10)` sobre fondo oscuro, mismo rol (panel "más tranquilo" que el bloque
  entrenador).
- Divisor vertical `sm:border-l`: `rgba(0,0,0,0.08)` → `rgba(255,255,255,0.08)`.
- Títulos/desc de pasos: `#F5F3EE` / `rgba(245,243,238,0.6)`.

### 7. Pricing

- Fondo de sección: `#100E18`.
- Badge de "beta gratuita" arriba: mismo tratamiento tenue violeta, ya funciona sobre oscuro
  con ajuste de opacidad menor si hace falta (verificar en implementación).
- **Cards no-populares:** pasan de `rgba(255,255,255,0.85)` a `rgba(255,255,255,0.05)` +
  `rgba(255,255,255,0.08)`, mismo lenguaje que el resto — texto `#F5F3EE`/`rgba(245,243,238,
  0.6)` en vez de los grises pensados para fondo claro.
- **Card "Pro" (popular) — resaltada, confirmado que se quiere, con un ajuste de contraste real
  encontrado al calcular, no asumido:** la propuesta inicial era usar `#8B7FFF` (violeta
  brillante) como parte del *fondo* en gradiente. Calculé el contraste de texto blanco sobre
  `#8B7FFF` puro: **~3.19:1** — pasa el mínimo para texto grande/bold (≥3:1) pero **no** para
  texto de la lista de features (`text-sm`, no calza como "texto grande", necesita 4.5:1). Por
  eso: el *fondo* de la card popular se mantiene en el gradiente ya probado
  (`#534AB7`→`#4239A3`, sin cambios, ya funciona), y `#8B7FFF` se usa solo para el **borde
  brillante** (`border: 1px solid rgba(139,127,255,0.6)`) y un **glow** (`box-shadow: 0 0 40px
  rgba(83,74,183,0.45)`) — así se consigue el "borde brillante" pedido sin poner texto sobre un
  fondo que no pasa contraste.
- Badge "Más popular": sin cambios (`bg-white text-purple-700`, ya funciona sobre cualquier
  fondo detrás por ser una pill blanca sólida).
- CTA no-clickeable "Disponible próximamente": mismo tratamiento, verificar contraste en
  implementación (ya era semi-transparente sobre violeta, debería seguir andando).

### 8. CTA final

- Fondo de sección: `#0D0C14`.
- Card violeta: mismo gradiente `#534AB7`→`#4239A3` (probado, sin cambios — mismo motivo que en
  Pricing, no se reemplaza por el tono brillante como fondo).
- Botón "Crear mi cuenta": mismo blanco sólido con texto violeta (ya tiene buen contraste,
  funciona igual sobre cualquier fondo detrás por ser una card propia) — gana
  `.btn-glow-hover` si aplica visualmente bien sobre fondo blanco (verificar en implementación;
  si el glow violeta no se nota sobre botón blanco, se deja solo con el estado hover que ya
  tiene).

### 9. Footer

- Fondo de sección: `#100E18`.
- `border-top`: `rgba(0,0,0,0.06)` → `rgba(255,255,255,0.08)`.
- Wordmark: `text-gray-700` → `#F5F3EE`.
- "¿Ya tenés cuenta? Iniciá sesión": `text-gray-400` → `rgba(245,243,238,0.5)`, link violeta sin
  cambios (`#534AB7`, ya tiene contraste correcto sobre oscuro — verificar en implementación de
  todas formas).

## Tech Stack / Convenciones

- Sin cambios de arquitectura: `app/page.tsx` sigue siendo Server Component, sin `"use client"`.
- Cambios en `app/page.tsx` (todas las secciones) + `app/globals.css` (clase `.btn-glow-hover`
  generalizada, clase nueva `.feature-card`).
- Ningún color/valor nuevo se inventa sin verificar contraste real donde haya texto de por
  medio (mismo criterio que se viene aplicando en toda esta serie de tareas).

## Accesibilidad

- Texto primario `#F5F3EE` sobre `#0D0C14`/`#100E18`: **~17.4:1** (AAA).
- Texto secundario `rgba(245,243,238,0.6)` sobre `#0D0C14`: **~6.7:1** (AA con margen).
- Card popular de Pricing: texto blanco sobre el gradiente `#534AB7`→`#4239A3` (sin cambios,
  ya probado en `specs/landing-page.md`) — **no** se pone texto sobre `#8B7FFF` (falla AA para
  texto chico, ver sección Pricing).
- Hover de `.feature-card`: cambio de `transform`/`background`/`border-color` — no depende de
  color como único indicador de estado (el levantamiento + brillo son dos señales, no una).
- Reveal (`animate-hero-reveal`) y movimiento continuo (EKG/blobs) del Hero: sin cambios, ya
  verificados bajo `prefers-reduced-motion` en la tarea anterior.

## Responsive

Se verifica en 375/768/1024/1280px en cada checkpoint de sección (no al final de todo) — mismo
criterio que las tareas anteriores, para no arrastrar un problema de layout de una sección a
la siguiente sin darse cuenta.

## Testing / Verificación

- `npx tsc --noEmit` y `npm run build` limpios en cada checkpoint.
- Captura visual de cada sección (Chrome headless con `--virtual-time-budget` si el Browser
  pane vuelve a fallar composición, mismo método ya usado en la tarea del Hero).
- Verificación de que no hay ningún punto del scroll donde el fondo vuelva a `#F5F3EE` o
  blanco — recorrido completo de arriba a abajo.
- Contraste verificado con cálculo real (no asumido) en cualquier combinación de color nueva
  que no esté ya cubierta en este spec.

## Boundaries

- **Siempre:** un solo acento (violeta, en sus dos intensidades) — nunca un segundo color;
  copy exacto sin parafrasear; verificar contraste real antes de dar una combinación por buena.
- **Preguntar antes:** cualquier extensión de la tipografía condensada más allá del Hero (ver
  "Decisiones transversales"); cualquier ajuste de la asimetría de "Cómo funciona".
- **Nunca:** volver a un fondo claro en cualquier sección; usar la clase `.dark` del dashboard
  para la landing (ver justificación); poner texto de tamaño normal sobre `#8B7FFF` puro sin
  verificar contraste primero.

## Success Criteria

- [ ] Las 9 áreas (navbar + 7 secciones + footer) en fondo oscuro, alternando `#0D0C14`/
  `#100E18`, sin ningún punto claro en el scroll.
- [ ] Único acento violeta en dos intensidades — coral retirado del Hero.
- [ ] Mockup de producto usa el mismo lenguaje de card que el resto (no gradiente aislado).
- [ ] Hover real en cards de Features (lift + cambio de tono) y en botones (`.btn-glow-hover`
  compartida entre navbar/Hero/CTA final).
- [ ] Card "Pro" de Pricing con borde brillante + glow (no con `#8B7FFF` como fondo de texto).
- [ ] "Cómo funciona" con la asimetría 4/3 intacta, copy sin cambios.
- [ ] Copy idéntico en las 9 áreas — cero variación respecto a lo ya aprobado.
- [ ] Contraste verificado (no asumido) en todas las combinaciones nuevas.
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] Sin overflow horizontal en 375/768/1024/1280px, verificado por sección.

## Open Questions

Resueltas por el usuario:
1. ~~Tipografía condensada~~ → confirmado: exclusiva del Hero, no se extiende a otros `<h2>`.
2. ~~`.btn-glow-hover` en el CTA final~~ → se evalúa visualmente en el checkpoint de esa
   sección; no se fuerza si el glow violeta no se nota bien sobre el botón blanco.
3. ~~Orden de checkpoints~~ → confirmado tal cual: Fundaciones de paleta (navbar +
   variables/clases compartidas) → Hero (homologación de tono + rename de clase) → Mockup →
   Por qué TrackFit Pro → Features → Cómo funciona → Pricing → CTA final + Footer → QA final.

Sin preguntas pendientes.
