# Spec: Presencia visual + movimiento en el Hero de la landing

## Estado
📝 Borrador — pendiente de revisión del usuario. No pasar a plan/tasks hasta aprobación.

## Contexto

`app/page.tsx` ya fue reescrita como landing de beta gratuita (ver `specs/landing-page.md`,
implementado y mergeado). El dueño del producto la ve "muy blanca, sin hook, sin movimiento al
scrollear" — el contenido está aprobado, falta presencia visual.

**Alcance de esta tarea: la sección Hero** (`app/page.tsx`, aprox. líneas 67-98 — badge,
`<h1>`, subcopy, CTA, texto bajo el CTA), **con una excepción explícita**: el degradado de
fondo (pedido en esta misma conversación) se aplica al `<div>` raíz de la página y su franja
visual se extiende hasta bien entrado el mockup — es la única pieza que toca algo fuera de la
`<section>` del Hero en sí. El resto de las secciones (features, cómo funciona, pricing, CTA
final) queda sin tocar, para una tarea aparte después de revisar este resultado.

## Objetivo

El Hero comunica presencia de marca (color) y un mínimo de movimiento al entrar a la página,
sin volverse un efecto que distraiga del mensaje o rompa la legibilidad. Éxito = el dueño del
producto deja de verlo "plano", el texto sigue siendo perfectamente legible, y no se introduce
ninguna regresión de performance/accesibilidad.

**Fuera de alcance (confirmado por el pedido):** parallax, cualquier cambio a features/cómo
funciona/pricing/CTA final/footer, librerías de animación nuevas salvo justificación explícita.

## Decisión técnica: CSS puro (`@keyframes` + `animation-delay`), sin wrapper cliente

El pedido proponía un wrapper cliente liviano con `IntersectionObserver` + CSS transitions,
asumiendo que hace falta JS para "animar al entrar en viewport". Reviso esa asunción antes de
construir sobre ella, tal como se pidió:

**El Hero está siempre dentro del viewport inicial** (es lo primero que se ve al cargar `/`,
antes de cualquier scroll) — no hay "entrar en viewport" que detectar. Es un problema de
animación de carga (`on mount`), no de scroll-reveal. Para ese caso, `IntersectionObserver` no
aporta nada que un `@keyframes` con `animation` de CSS puro no resuelva ya, y **el proyecto ya
tiene exactamente este patrón establecido**: `app/globals.css` líneas 193-225 define
`.animate-page-in` (`pageIn` keyframe, fade + `translateY(5px)`) y `.animate-card-in` (`cardIn`
keyframe, fade + `translateY(10px)`), ambas con `animation: ... ease-out both;`, sin JS, ya en
uso en la app.

**Decisión: reusar ese mismo patrón para el Hero**, en vez de introducir un componente cliente
nuevo. Razones:
- La página sigue siendo 100% Server Component — ni siquiera hace falta el "wrapper liviano",
  es una mejora sobre la restricción técnica planteada, no un incumplimiento de ella.
- Consistencia con el código ya existente (`animate-page-in`/`animate-card-in`) en vez de sumar
  un segundo mecanismo de animación en paralelo para el mismo tipo de efecto.
- Cero JS = cero riesgo de flash-of-unstyled-content por timing de hidratación, cero coste de
  bundle.
- No se descarta `IntersectionObserver` para siempre: cuando se aborde la tarea de "cómo
  funciona"/"pricing"/etc. (secciones que si están fuera del viewport inicial y necesitan
  detectar scroll real), ahí sí va a hacer falta un client component con
  `IntersectionObserver` — pero corresponde a esa tarea, no a esta. Lo dejo anotado en "Open
  Questions" para que no sea una sorpresa en la próxima spec.

**No se evalúa ninguna librería** (Framer Motion, etc.) — no hay justificación: el efecto
pedido (fade + slide-up sutil, sin parallax) es exactamente lo que ya resuelve el patrón
`@keyframes` existente del proyecto.

## Especificación de la animación

Nuevo bloque en `app/globals.css`, junto a `.animate-page-in`/`.animate-card-in` (mismo
patrón, con una diferencia: agrego el guard de `prefers-reduced-motion` que el patrón
existente no tiene — ver "Accesibilidad"):

```css
@media (prefers-reduced-motion: no-preference) {
  @keyframes heroReveal {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-hero-reveal {
    animation: heroReveal 600ms ease-out both;
  }
}
```

Con `prefers-reduced-motion: reduce`, la regla completa no aplica → los elementos quedan en su
estado final (visible, sin transform) desde el primer render, sin animación. Mismo
razonamiento cubre además a navegadores sin JS (esto es CSS puro, no depende de hidratación) y
a cualquier fallo de red en el bundle de React — el HTML servido ya trae la clase, el CSS hace
el resto.

**Stagger** (cascada, no todo aparece a la vez) vía `animation-delay`. **Corregido durante la
implementación:** las utilidades `delay-*` de Tailwind setean `transition-delay`, no
`animation-delay` — no tienen ningún efecto sobre una animación por `@keyframes` como esta
(confirmado con computed styles reales en el navegador, no era solo una suposición). Se usa la
sintaxis de propiedad arbitraria de Tailwind (`[animation-delay:Xms]`) en su lugar:

| Elemento | Clase | Delay |
|---|---|---|
| Badge "🚀 Beta gratuita" | `animate-hero-reveal` | 0ms (sin modificador) |
| `<h1>` | `animate-hero-reveal [animation-delay:100ms]` | 100ms |
| Subcopy | `animate-hero-reveal [animation-delay:200ms]` | 200ms |
| Fila de CTA (botón) | `animate-hero-reveal [animation-delay:300ms]` | 300ms |
| Texto bajo el CTA | `animate-hero-reveal [animation-delay:500ms]` | 500ms |

## Especificación de los "blobs" decorativos

Objetivo: presencia de color de marca sin comprometer legibilidad. Dos formas blureadas,
tratamiento idéntico al ya usado en el resto de la página (estilos inline para color de marca,
mismo patrón que el resto de `app/page.tsx`), tratadas como **elementos ambientales estáticos**
(no animan — el movimiento vive en el contenido, no en el fondo, para no competir por
atención).

**Blob 1 — grande, esquina superior derecha, detrás del badge/h1:**
```tsx
<div
  aria-hidden="true"
  className="pointer-events-none absolute -top-16 -right-20 h-64 w-64 sm:-top-24 sm:-right-24 sm:h-[420px] sm:w-[420px] rounded-full"
  style={{ background: "#534AB7", opacity: 0.18, filter: "blur(90px)" }}
/>
```

**Blob 2 — mediano, mitad izquierda, más abajo (a la altura de la fila de CTA), tono más claro
para dar profundidad (no dos blobs idénticos):**
```tsx
<div
  aria-hidden="true"
  className="pointer-events-none absolute top-1/2 -left-24 h-52 w-52 sm:-left-32 sm:h-80 sm:w-80 rounded-full"
  style={{ background: "#8884DE", opacity: 0.16, filter: "blur(80px)" }}
/>
```

(`#8884DE` = `brand-300` en `tailwind.config.ts`, ya en la paleta del proyecto — no es un
color nuevo.)

**Contenedor:** la `<section>` del Hero pasa a `relative overflow-hidden` (hoy no tiene
`position`). `overflow-hidden` es necesario porque los blobs se posicionan parcialmente fuera
del borde (`-top-16`, `-right-20`, `-left-24`) a propósito — si sangraran sin recortar en
mobile podrían generar scroll horizontal; con `overflow-hidden` en la sección quedan
recortados prolijamente sin afectar el resto de la página (secciones hermanas no se ven
afectadas, cada `<section>` es su propio contenedor).

**Capas:** blobs con `absolute` (quedan detrás por orden de DOM, se insertan primero); todo el
contenido de texto/CTA existente se envuelve en un `<div className="relative z-10 ...">` para
garantizar que quede por encima incluso si algún blob se solapa visualmente con texto en
viewports intermedios.

**Legibilidad:** opacidad 16-18% + blur 80-90px sobre fondo `#F5F3EE` sólido cambia el color de
fondo percibido en muy poco (una mezcla apenas perceptible hacia lila, no un bloque de color
sólido) — el contraste de `text-gray-900`/`text-gray-500` contra ese fondo casi no se mueve
respecto al `#F5F3EE` plano actual (que ya pasa AA cómodamente). Se verifica igual con captura
+ inspección en la fase de implementación, no se asume sin mirar.

## Fondo de la sección — reevaluado

Mi primera respuesta fue "no cambiar el fondo, dejarlo todo en `#F5F3EE` plano" — la
justifiqué mal: el problema real no es "cualquier variación de color rompe el vidrio de la
navbar", es específicamente un **salto discreto entre dos colores planos distintos** en el
borde de una sección. Un degradado que nunca tiene ese salto no tiene ese problema. Lo
reviso en serio:

**Por qué un degradado continuo sí funciona (mecanismo concreto, no "debería andar"):**
el color no cambia en un punto — se acerca gradualmente al `#F5F3EE` de base y **se aplana
antes de llegar al borde real**, quedando ya en `#F5F3EE` puro un buen tramo antes de donde
técnicamente "termina" el degradado. Como todo lo que viene después (mockup en adelante) ya es
`#F5F3EE` sólido, y el degradado también terminó siendo `#F5F3EE` sólido antes de ese punto,
no hay ningún píxel donde dos colores distintos se toquen — es matemáticamente imposible que
haya costura, no solo "poco perceptible". El límite exacto de dónde "termina" el degradado deja
de importar porque ambos lados de ese límite ya son el mismo color.

**Propuesta concreta:**

Se aplica como `background-image` (con `background-color: #F5F3EE` como base/fallback) sobre
el `<div>` raíz de la página (hoy tiene `style={{ background: "#F5F3EE", ... }}` en la línea
del wrapper) — no un contenedor nuevo, mismo elemento, se le agrega una capa:

```tsx
style={{
  backgroundColor: "#F5F3EE",
  backgroundImage:
    "linear-gradient(180deg, #F1EFFA 0%, #F3F1F4 30%, #F5F3EE 65%, #F5F3EE 100%)",
  backgroundSize: "100% 1400px",
  backgroundRepeat: "no-repeat",
  colorScheme: "light",
}}
```

- **Dirección:** vertical (`180deg`, de arriba hacia abajo) — el "scroll" pedido es vertical,
  tiene que ser ese eje.
- **Colores — pasos muy cercanos entre sí, ninguno de alto contraste:**
  - `0%` → `#F1EFFA`: `#F5F3EE` empujado levemente hacia el lila de marca (mezcla con
    `brand-50`/`brand-100` de `tailwind.config.ts`). Es la parte más "tintada" de todo el
    degradado y sigue siendo casi blanco — el `Δ` contra `#F5F3EE` es mínimo a simple vista.
  - `30%` → `#F3F1F4`: a mitad de camino de vuelta a neutro, todavía con un dejo de lila.
  - `65%` → `#F5F3EE`: ya llegó al color base — **acá termina la transición real**, mucho
    antes del final del área cubierta.
  - `100%` → `#F5F3EE`: repetido a propósito (no es necesario técnicamente, pero deja
    explícito en el propio código que el 35% final es zona de colchón plana, no un olvido).
- **`background-size: 100% 1400px`:** el degradado ocupa una franja fija de 1400px de alto
  desde el tope de la página (arranca detrás de la navbar, atraviesa el Hero y sigue bien
  entrado en el mockup — a un ancho de pantalla típico eso cubre navbar + Hero + gran parte del
  mockup). `background-repeat: no-repeat` evita que se repita más abajo — pasados los 1400px,
  lo que se ve es directamente el `backgroundColor: #F5F3EE` plano de base, que es exactamente
  el mismo valor final del degradado (`#F5F3EE` desde el 65%) — de nuevo, incapaz de generar
  costura porque ambos lados coinciden.
  - 1400px es una aproximación razonable (no depende de medir el alto real del mockup en cada
    breakpoint) — como el "colchón" empieza en el 65% (≈910px) y todo lo posterior ya es
    `#F5F3EE`, un cálculo de altura real del mockup un poco más largo o más corto no genera
    ningún problema visual: en el peor caso (mockup termina más abajo de los 1400px) esa parte
    final simplemente ya viene plana desde antes, que es el comportamiento esperado.
  - Se confirma el número final con inspección visual real en la fase de implementación (375px,
    768px, 1024px, 1280px) — si en algún breakpoint el degradado se corta antes de tiempo (se
    ve "muy corto"), se ajusta el valor ahí, no se asume que 1400px es perfecto sin mirarlo.
- **Navbar:** no requiere cambios. Su `background: rgba(245,243,238,0.85)` + `backdrop-filter:
  blur` sigue funcionando porque el tramo de degradado que queda detrás suyo (los primeros
  ~80px, altura de la navbar) es el más tintado de todos (`#F1EFFA`) pero sigue estando a
  simple vista casi indistinguible de `#F5F3EE` — el vidrio esmerilado sobre esa franja se ve
  como siempre, con un tinte apenas perceptible que de hecho refuerza la sensación de
  continuidad de color en vez de romperla.

**Sobre `background-attachment: fixed` — evaluado y descartado, con razón distinta a la
primera vuelta (no es "genera costura"):**

`fixed` no logra lo que se pidió. Lo que hace `background-attachment: fixed` es anclar la
imagen de fondo a coordenadas del **viewport**, no del documento — el fondo deja de moverse
con el scroll (por eso el nombre). El efecto perceptible es "el color que ves en cada punto de
la pantalla no cambia mientras scrolleás" — el elemento (el contenido) se mueve por encima de
un fondo que se queda fijo en su lugar dentro de la ventana. Eso es exactamente lo **opuesto**
a "una transición gradual de tono a lo largo del scroll": con `fixed`, mientras estás dentro de
la franja cubierta por el fondo, el color de fondo que ves **no progresa en absoluto** —
scrollees lo que scrollees, ves el mismo fondo estático, y recién cambiaría de golpe una vez
que el contenedor del degradado termina de pasar por completo (lo que sí sería una costura,
justo lo que se quiere evitar). Para que el tono progrese visiblemente a medida que uno
scrollea — que es literalmente lo pedido — el fondo tiene que scrollear junto con el documento,
es decir, el comportamiento por default (`background-attachment: scroll`, que es lo que ya
propone la implementación de arriba al no declarar la propiedad).

Nota aparte, no es el motivo principal: Safari de iOS históricamente tiene soporte poco
confiable para `background-attachment: fixed` (lo ignora, cae a `scroll`, o genera jank de
repintado en scroll) — un motivo más para no usarlo, pero secundario: aunque el soporte fuera
perfecto en todos los navegadores, `fixed` seguiría sin producir el efecto pedido, por cómo
funciona la propiedad en sí. No se usa `fixed` en esta implementación, así que no hace falta
verificarlo en iOS Safari real — si en algún momento futuro se reconsiderara para otro efecto
(ej. un fondo que se sienta "anclado" a propósito), ahí sí habría que confirmarlo en un
dispositivo iOS real antes de asumir que funciona, no alcanza con Chrome/DevTools.

**Alcance de este cambio puntual:** el degradado vive en el `<div>` raíz de la página (fuera
de la `<section>` del Hero en sí) y su franja cubierta se extiende visualmente hasta bien
entrado el mockup, por pedido explícito de esta conversación — es la única pieza de esta tarea
que toca algo fuera de los límites literales de la sección Hero (líneas ~67-98). El resto de
la restricción de alcance (no tocar features/cómo funciona/pricing/CTA final/footer) se
mantiene igual — esas secciones siguen en `#F5F3EE` plano sin ningún cambio, tanto porque el
degradado ya se aplanó antes de llegar ahí como porque no fue lo que se pidió tocar.

## Estructura final del Hero (referencia)

```
<section className="relative overflow-hidden flex flex-col items-center text-center px-6 pt-20 pb-16 gap-6">
  {/* Blob 1 */}
  {/* Blob 2 */}
  <div className="relative z-10 flex flex-col items-center gap-6">
    <span className="... animate-hero-reveal">badge</span>
    <h1 className="... animate-hero-reveal delay-100">...</h1>
    <p className="... animate-hero-reveal delay-200">...</p>
    <div className="... animate-hero-reveal delay-300">CTA</div>
    <p className="... animate-hero-reveal delay-500">...</p>
  </div>
</section>
```

Nota: el wrapper interno con `gap-6` reemplaza el `gap-6` que hoy está en la propia
`<section>` (se mueve un nivel adentro); la `<section>` pasa a `relative overflow-hidden` sin
`gap` propio.

## Tech Stack / Convenciones

- Next.js 14 App Router — `app/page.tsx` sigue siendo Server Component, sin `"use client"`.
- Cambios en 2 archivos: `app/page.tsx` (JSX del Hero) y `app/globals.css` (nuevo bloque de
  keyframes, mismo lugar/estilo que `.animate-page-in`/`.animate-card-in`).
- Paleta: `#534AB7` (brand-500) y `#8884DE` (brand-300), ambos ya en `tailwind.config.ts` —
  no se agregan colores nuevos.
- Estilo de código: inline `style={{}}` para color/opacity/filter de los blobs, igual que el
  resto de `app/page.tsx` ya hace para todo lo relacionado a color de marca.

## Accesibilidad

- `prefers-reduced-motion: reduce` → sin animación, contenido visible de inmediato (guard
  explícito en el CSS, ver arriba — mejora sobre el patrón `animate-page-in`/`animate-card-in`
  existente, que hoy no tiene este guard; no se toca ese código existente en esta tarea, solo
  se aplica el guard a la clase nueva).
- Blobs con `aria-hidden="true"` y `pointer-events-none` — puramente decorativos, no deben
  anunciarse a lectores de pantalla ni interceptar clicks/taps sobre el contenido.
- Jerarquía de heading sin cambios (`<h1>` sigue siendo `<h1>`, solo gana una clase de
  animación).
- Sin nuevos elementos interactivos, sin cambios de foco/tabindex.
- Sin JS nuevo → no hay riesgo de contenido invisible por fallo de hidratación o JS
  deshabilitado.

## Responsive

Blobs con tamaño reducido en mobile (`h-64 w-64` / `h-52 w-52`, ~256px/208px) y tamaño mayor
desde `sm:` (~420px/320px) — evita que en 375px el blob ocupe una porción desproporcionada del
viewport, pero sigue siendo visible y aportando color a esa escala. `overflow-hidden` en la
sección evita scroll horizontal en cualquier ancho. Se verifica en 375px, 768px, 1024px, 1280px
en la fase de implementación (Browser tool).

## Testing / Verificación

No hay lógica de negocio (es CSS + JSX estático). Verificación manual:
- Cargar `/` sin sesión → badge, h1, subcopy, CTA y texto helper aparecen en cascada (fade +
  slide-up), no todos a la vez.
- DevTools → emular `prefers-reduced-motion: reduce` → recargar → todo el Hero visible de
  inmediato, sin animación.
- Inspección visual en 375px / 768px / 1024px / 1280px — blobs visibles y proporcionados, sin
  scroll horizontal, texto legible en todos los tamaños.
- Confirmar que el badge/CTA (que ya tienen su propio `background` con opacidad) siguen
  viéndose bien superpuestos a los blobs, sin choque de color.
- Scroll lento y deliberado desde el tope de la página hasta pasar el mockup, mirando
  específicamente si hay algún punto con salto de color perceptible (contra la navbar al
  principio, y contra el resto de la página al final). Ajustar `background-size` si en algún
  breakpoint el degradado se corta antes de lo esperado.
- Confirmar visualmente que el tramo detrás de la navbar (los primeros ~80px) no le cambia el
  aspecto al efecto de vidrio esmerilado existente.
- `npx tsc --noEmit` (aunque el cambio es casi todo CSS/JSX, confirma que no se rompió nada de
  tipos en `app/page.tsx`).

## Boundaries

- **Siempre:** blobs con `aria-hidden`+`pointer-events-none`; animación bajo
  `prefers-reduced-motion: no-preference`; mantener `app/page.tsx` como Server Component (sin
  `"use client"`).
- **Preguntar antes:** cualquier cambio fuera de la sección Hero (líneas ~67-98); cualquier
  necesidad real de librería de animación o de un client component (no debería surgir con este
  approach, pero si aparece, se justifica antes de agregarla, no se asume).
- **Nunca:** parallax; animación que dependa de scroll para el Hero (no hace falta, ya está en
  el viewport inicial); tocar `components/shared/PageTransition.tsx` (el `CLAUDE.md` marca ese
  archivo como passthrough intencional, no relacionado a esta tarea).

## Success Criteria

- [ ] Hero anima fade + slide-up en cascada al cargar, sin JS (CSS puro).
- [ ] Dos blobs de color de marca visibles detrás del contenido, sin afectar legibilidad.
- [ ] `prefers-reduced-motion: reduce` desactiva la animación completamente.
- [ ] Sin scroll horizontal en 375px.
- [ ] `app/page.tsx` sigue sin `"use client"`.
- [ ] `npx tsc --noEmit` limpio.
- [ ] Degradado vertical sutil visible desde el tope de la página hasta bien entrado el
  mockup, sin ningún punto de salto de color perceptible (ni contra la navbar, ni contra las
  secciones planas de más abajo).
- [ ] `background-attachment: fixed` NO se usa (confirmado que no logra el efecto pedido, ver
  spec).

## Open Questions

1. ¿El tamaño/posición de los blobs propuestos (esquina superior derecha grande + medio
   izquierda) te convence, o preferís otra composición (ej. uno solo, más centrado; o 3 más
   pequeños)? Es la parte más subjetiva de este spec — fácil de ajustar en la fase de
   implementación si al verlo no convence, pero mejor alinear antes.
2. Confirmado para la próxima tarea (no bloquea esta): cuando se ataquen las secciones
   restantes (features/cómo funciona/pricing/CTA final) con scroll-reveal real, ahí sí va a
   hacer falta introducir un client component con `IntersectionObserver` (esas secciones no
   están en el viewport inicial). Lo dejo anotado para que no sea una sorpresa de alcance en
   esa spec.
