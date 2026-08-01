# Spec: Sección "Por qué TrackFit Pro" (diferenciación vs. competencia)

## Estado
✅ Revisado y aprobado por el usuario — las 3 Open Questions están resueltas y el copy del
bloque 2 quedó corregido y confirmado. Listo para pasar a plan/tasks.

## Contexto

`app/page.tsx` ya tiene landing completa (Hero con presencia visual, mockup, Features, Cómo
funciona, Pricing, CTA final — ver `specs/landing-page.md` y `specs/landing-hero-motion.md`,
ambas implementadas). Se pide una sección nueva basada en una auditoría real de competencia
(BuilderPro, Entrenador Pro, Trainerize, TrueCoach, Everfit, My PT Hub, SoloPerformance,
Comunidad Lift, Trainera) — 4 bloques, cada uno atacando una debilidad real y documentada de
esas apps, no genérica.

**Copy confirmado (no se reabre):**
1. 💳 Cobrás en pesos, sin sorpresas — Vía Mercado Pago, sin conversión de dólares ni
   comisiones raras. El precio que ves es el que pagás, todos los meses.
2. 📦 Todo incluido, sin letra chica — Ninguna función clave queda trabada detrás de un plan
   superior o un cobro extra. Lo que arrancás usando es lo que seguís teniendo.
3. 🇦🇷 En español de Argentina, de verdad — No es una traducción — series, repeticiones y
   descanso, como los decís vos.
4. 📊 Tu historial de cargas, siempre a mano — Cada serie, cada peso, cada progreso —
   ordenado y estable, sin que la app se cierre sola.

**Nota sobre el bloque 2 (corregido en revisión, antes de implementar):** la redacción
original del cuerpo enumeraba "Chat, corrección de videos e historial de cargas" — las mismas
3 funciones que Features lista como título de card dos segundos después en el scroll, sin
ángulo nuevo (repetición literal, no refuerzo). Se reemplazó por el principio general ("ninguna
función clave detrás de un plan superior") sin nombrar funciones puntuales — evita la colisión
con Features y sigue siendo específico (no genérico) porque ataca directamente el patrón de
"función core bloqueada en plan superior" que la auditoría de competencia identificó. Se
descartó a propósito una alternativa que insinuaba implícitamente que nada cambia entre beta y
post-beta — el límite de alumnos sí varía por plan (`lib/plans.ts`), y esa alternativa hubiera
contradicho eso.

## Objetivo

Un visitante que está comparando TrackFit Pro contra alternativas (el público de esta sección
— alguien que ya usó o evaluó una de las apps auditadas) ve, en 4 golpes concretos, por qué
esas apps le generaron fricción y por qué acá no pasa lo mismo. No es una lista de features
genérica (eso ya lo cubre "Todo lo que necesitás como entrenador") — es una sección de
confianza/objeción, con tono de certeza.

**Éxito** = la sección se lee como distinta de Features (no como "más de lo mismo" al lado),
el copy confirmado queda intacto, y la ubicación elegida tiene una razón editorial explícita,
no "porque sí".

## Dónde va — decisión y justificación

**Propuesta: después del mockup, antes de Features** (entre línea ~157 y ~159 de
`app/page.tsx` hoy — es decir, orden final: Navbar → Hero → Mockup → **Por qué TrackFit Pro**
→ Features → Cómo funciona → Pricing → CTA final).

**Por qué no después de Features:** el público de esta sección ya viene comparando (evaluó o
usa una de las 9 apps auditadas) — llega con objeciones activas ("¿esto también me va a cobrar
en dólares?", "¿el chat es un addon?"). Un visitante en modo comparación necesita que le saquen
esas dudas *antes* de leer una lista de features (que en el peor caso lee como "otra lista más
igual a la de Trainerize"), no después. Poner la sección de diferenciación primero hace que el
visitante llegue a Features ya predispuesto a favor, en vez de neutral.

**Por qué no antes del mockup (pegado al Hero):** el mockup es el primer "esto es real, así se
ve" — remueve la duda de "¿esto existe de verdad o es una landing vacía?" antes de pasar a
argumentos de por qué elegirlo sobre otra cosa. Poner la sección de diferenciación antes del
mockup sería argumentar antes de mostrar el producto.

**Riesgo de esta elección (para que quede explícito, no oculto):** Hero → Mockup → esta sección
→ Features son 4 bloques seguidos de "por qué confiar/qué incluye" antes de llegar a "cómo
funciona" (que es donde arranca la explicación operativa). Si en la implementación se siente
como demasiado peso de persuasión antes de cualquier explicación de uso, es un ajuste de orden
de una línea (mover la sección), no un rediseño.

## Tratamiento visual

### Grid: 2×2, no 1×4 ni 4-en-fila

4 bloques → `grid-cols-1 sm:grid-cols-2` (mobile apilado, desde `sm:` 2×2). No se usa
`sm:grid-cols-4` — con solo 4 palabras de título + una oración de descripción cada uno,
4-en-fila en desktop quedaría angosto y forzaría wrapping feo del copy ya confirmado (que no
se puede editar para que quepa mejor). 2×2 da más ancho por card, mismo criterio que ya se usó
para el grid de Pricing (3 planes, no forzados a una fila si no entran cómodos — acá aplica el
mismo principio con 4 en vez de 3).

### Cards: mismo lenguaje que Features, con un acento que las distingue

Reutilizo el patrón de card ya establecido (`rounded-2xl`, `background:
rgba(255,255,255,0.85)`, `border: 0.5px solid rgba(0,0,0,0.07)`, `backdropFilter: blur(8px)`)
— **no invento un cuarto lenguaje visual de card en la misma página**. La diferencia con
Features no está en la forma de la card sino en:

- **Padding mayor** (`p-6` en vez de `p-5` de Features) — son 4 bloques, no 6, cada uno puede
  respirar más; refuerza que esto es "4 argumentos fuertes", no "una lista de funciones".
- **Icono: emoji del copy confirmado, sobre chip circular sólido** (no el tint suave de
  10% que usa Features con SVGs monocromáticos). `h-12 w-12 rounded-full` con `background:
  #534AB7` sólido, emoji centrado en tamaño `text-2xl`. Es deliberadamente más "punchy" que el
  tratamiento de Features (chip cuadrado tenue con ícono lineal) — un golpe de certeza por
  bloque, no una lista neutra. Los emoji ya vienen elegidos en el copy confirmado (💳📦🇦🇷📊)
  — se usan tal cual, no se reemplazan por SVG custom (inventar un ícono para "🇦🇷 en español
  de Argentina" sería peor que la bandera misma).
- **Título en el mismo peso que Features** (`font-bold text-gray-900`), pero un pelo más
  grande (`text-base` en vez de heredar el tamaño default de `<p>`) dado el padding mayor de
  la card.

### Encabezado de sección

`<h2>` con el mismo tratamiento tipográfico que el resto (`text-2xl font-black text-gray-900
text-center`, `letterSpacing: -0.5px`): **"Por qué TrackFit Pro"**. Sin subcopy debajo — el
copy de los 4 bloques ya confirmado no incluye una bajada de sección, y no corresponde que yo
invente una línea nueva sin que el dueño del producto la confirme (mismo criterio que ya se
aplicó con el copy de "Cómo funciona" en `specs/landing-page.md`: el copy real lo aprueba el
dueño del producto, no se improvisa). Si se quiere una bajada, queda como Open Question.

## Claro vs. oscuro — decisión y justificación

La pregunta asume que "el trabajo del Hero" dejó un tratamiento oscuro — vale la pena
desambiguar primero qué es oscuro en la página HOY y qué no, porque son dos cosas distintas:

- **El Hero en sí no es oscuro** — es fondo claro (`#F5F3EE` con el degradado sutil hacia
  lila) con blobs de color de marca. Lo que sí es oscuro en la página son otros dos elementos
  puntuales: la **card del mockup** (`linear-gradient(135deg, #1A1A1A, #2C2C2A, #1E1E2E)`) y el
  bloque de **CTA final** (`linear-gradient(135deg, #534AB7, #4239A3)`, oscuro-púrpura, no
  negro).

**Decisión: esta sección se queda en la familia clara** (fondo de página `#F5F3EE`, cards
`rgba(255,255,255,0.85)`), igual que Features/Cómo funciona/Pricing. No se hace una sección de
fondo oscuro ni un bloque púrpura sólido tipo CTA final.

**Por qué:** en la página tal como está hoy, el único bloque de púrpura sólido de pantalla
completa es el CTA final — funciona como el "momento" de la página, el punto donde se pide la
acción. Si esta sección nueva (que va bastante antes, cerca del principio) también usa un
fondo púrpura sólido, dos cosas oscuras compitiendo por atención antes de llegar al CTA real le
resta impacto al CTA final cuando el visitante por fin llega ahí — dejaría de sentirse como un
momento distinto. La card oscura del mockup tampoco es el patrón a copiar: es una card flotante
sobre fondo claro que simula una pantalla de verdad (croma de "esto es la app"), no un
tratamiento de sección — no aplica al contenido de esta sección (4 argumentos de texto, no una
captura de producto).

La "presencia visual" que sí se hereda del trabajo del Hero es la de **color de marca sobre
fondo claro** (chips sólidos en `#534AB7`, no un fondo oscuro completo) — eso es lo que se
aplica acá vía los chips circulares sólidos de los íconos.

## Estructura de referencia

```tsx
{/* ── Por qué TrackFit Pro ── */}
<section className="px-6 pb-20">
  <div className="max-w-4xl mx-auto">
    <h2 className="text-2xl font-black text-gray-900 text-center mb-10" style={{ letterSpacing: "-0.5px" }}>
      Por qué TrackFit Pro
    </h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[
        { emoji: "💳", title: "Cobrás en pesos, sin sorpresas", desc: "Vía Mercado Pago, sin conversión de dólares ni comisiones raras. El precio que ves es el que pagás, todos los meses." },
        { emoji: "📦", title: "Todo incluido, sin letra chica", desc: "Ninguna función clave queda trabada detrás de un plan superior o un cobro extra. Lo que arrancás usando es lo que seguís teniendo." },
        { emoji: "🇦🇷", title: "En español de Argentina, de verdad", desc: "No es una traducción — series, repeticiones y descanso, como los decís vos." },
        { emoji: "📊", title: "Tu historial de cargas, siempre a mano", desc: "Cada serie, cada peso, cada progreso — ordenado y estable, sin que la app se cierre sola." },
      ].map((item) => (
        <div key={item.title} className="rounded-2xl p-6 flex flex-col gap-3" style={{ background: "rgba(255,255,255,0.85)", border: "0.5px solid rgba(0,0,0,0.07)", backdropFilter: "blur(8px)" }}>
          <div className="h-12 w-12 rounded-full flex items-center justify-center text-2xl" style={{ background: "#534AB7" }} aria-hidden="true">
            {item.emoji}
          </div>
          <p className="font-bold text-base text-gray-900">{item.title}</p>
          <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
        </div>
      ))}
    </div>
  </div>
</section>
```

Nota: `aria-hidden="true"` en el chip del emoji — el emoji es redundante con el título de
texto que ya está al lado (ver Accesibilidad).

## Accesibilidad

- `<h2>` único para la sección, jerarquía consistente con el resto de la página (no hay
  `<h3>` dentro — los 4 bloques no son subsecciones, son ítems de una lista visual).
- Emoji dentro del chip con `aria-hidden="true"` — es decorativo/redundante (el `title` de
  cada bloque ya transmite el mismo contenido en texto real); sin esto, un lector de pantalla
  anunciaría el nombre largo del emoji (ej. "bandera: Argentina") antes de leer el título,
  ruido innecesario.
- Contraste: texto `text-gray-900`/`text-gray-500` sobre `rgba(255,255,255,0.85)` — mismo
  patrón ya validado en Features, sin cambios de color de texto.
- Sin elementos interactivos nuevos (no hay links/botones en esta sección) — no aplica
  keyboard nav adicional.

## Responsive

- Mobile (`<640px`): `grid-cols-1`, 4 cards apiladas.
- `sm:` (≥640px): `grid-cols-2` — 2×2. Se mantiene igual en `lg:`/`xl:` (no se agrega un tercer
  breakpoint a 4 columnas — mismo criterio que el resto de la página, que no usa `md:`/`lg:`
  para grids).
- Verificar en 375px/768px/1024px/1280px que el copy más largo (bloque 1 y 4, las
  descripciones más extensas) no genera cards de alturas muy dispares dentro de la misma fila
  en 2×2 — si se ve desparejo, evaluar `items-stretch` (ya es el default de CSS grid) o ajustar
  el line-height, no acortar el copy confirmado.

## Tech Stack / Convenciones

- Next.js 14 App Router — sigue siendo Server Component, sin `"use client"` (sección estática,
  sin interactividad).
- Un solo archivo tocado: `app/page.tsx` (nueva `<section>` insertada entre mockup y Features).
- Sin animación de entrada en esta tarea — no se pidió, y agregarla sin que se pida sería
  scope creep sobre una tarea ya acotada a "sección nueva con copy y ubicación". Si se quiere
  el mismo tratamiento de reveal que el Hero, es tarea aparte (coincide con la nota ya dejada
  en `specs/landing-hero-motion.md` sobre que las secciones fuera del viewport inicial van a
  necesitar `IntersectionObserver`, no CSS puro).

## Testing / Verificación

- `npx tsc --noEmit` y `npm run build` limpios.
- Inspección visual en 375/768/1024/1280px — grid 1 y 2×2 correctos, sin overflow horizontal,
  cards de altura razonablemente pareja.
- Confirmar que el orden final de secciones en el DOM es: Hero → Mockup → Por qué TrackFit Pro
  → Features → Cómo funciona → Pricing → CTA final.
- Lectura del texto renderizado (`get_page_text` o similar) contra el copy confirmado en este
  spec, carácter por carácter (incluye el emoji 🇦🇷 y el guión largo "—") — no debe haber
  ninguna variación respecto a lo aprobado.

## Boundaries

- **Siempre:** copy de los 4 bloques exactamente como está confirmado (sin parafrasear, sin
  "mejorar" redacción); mismo lenguaje de card que Features (no un cuarto estilo de card
  nuevo); `app/page.tsx` sigue sin `"use client"`.
- **Preguntar antes:** cualquier subcopy/bajada de sección que no esté en el copy confirmado;
  cualquier ajuste de orden respecto a Hero→Mockup→**esta sección**→Features si al verlo
  implementado se siente mal ubicada (ver "Riesgo de esta elección").
- **Nunca:** tocar Features/Cómo funciona/Pricing/CTA final/footer; usar fondo oscuro o
  púrpura sólido de pantalla completa para esta sección (le resta impacto al CTA final, ver
  justificación arriba).

## Success Criteria

- [ ] Sección nueva entre Mockup y Features, con `<h2>` "Por qué TrackFit Pro".
- [ ] 4 cards en grid `grid-cols-1 sm:grid-cols-2`, copy exacto (sin parafrasear).
- [ ] Cards en familia visual clara (mismo lenguaje que Features), sin fondo oscuro de sección.
- [ ] Emoji de cada bloque con `aria-hidden="true"`.
- [ ] `npx tsc --noEmit` y `npm run build` limpios.
- [ ] Sin overflow horizontal en 375/768/1024/1280px.

## Open Questions

Resueltas por el dueño del producto:
1. ~~Orden de la sección~~ → confirmado: Hero → Mockup → Por qué TrackFit Pro → Features.
2. ~~Bajada bajo el `<h2>`~~ → no hace falta, el título solo alcanza. No se agrega subcopy.
3. ~~Tratamiento del ícono~~ → confirmado: círculo sólido `#534AB7` con el emoji (no el
   tratamiento tenue de Features) — es justo lo que hace que la sección se sienta distinta a
   Features en vez de redundante.

Todo lo demás — copy del bloque 2 corregido y confirmado (ver "Contexto"). Sin preguntas
pendientes.
