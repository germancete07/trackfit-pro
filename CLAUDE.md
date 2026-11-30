# TrackFit Pro — Guía rápida para Claude Code

Referencia de arquitectura y convenciones. Mantener corto: esto se carga en cada sesión.

## Stack
- Next.js 14 (App Router), TypeScript
- Supabase (Postgres + Auth + Storage + Realtime + Database Webhooks)
- Tailwind CSS
- Deploy: Vercel (producción en `trackfit-pro.vercel.app`)
- PDF: `@react-pdf/renderer`

## Roles y modelo de datos clave
- Un usuario es `trainer` o `student`, definido en `profiles.role`.
- `profiles.trainer_id` vincula un alumno a su entrenador.
- `profiles.archived` marca alumnos archivados (no eliminados).
- Planes: `profiles.plan` (`starter` / `pro` / `elite`), límites definidos en `lib/plans.ts` (`PLANS`, `getEffectiveLimit`). Ojo: el límite efectivo depende de `plan_expires_at` y `trial_ends_at`, no solo de `plan`.

### Tablas principales
- `profiles` — usuarios (trainers y students)
- `sessions` — sesiones de entrenamiento programadas (status: pending/active/completed)
- `exercise_logs` — **una fila por serie cargada** (no por sesión ni por ejercicio). Ojo con triggers en esta tabla: se disparan una vez por serie.
- `session_templates` / `routine_assignments` — rutinas y su asignación a alumnos, con días y ejercicios
- `notifications` — insertadas por triggers SQL (ver abajo), consumidas por `NotificationBell.tsx` / `NotificationsView.tsx`
- `template_exercises.target_reps` / `exercises.target_reps` (integer[], nullable) — objetivo de reps por serie, estructurado. `NULL` en rutinas creadas antes de migration_v35 (sin backfill); la UI hace fallback parseando el `reps` de texto libre con `lib/repsParsing.ts`. Rango válido 6–25 al definirlo en el armador.
- `exercise_logs.target_reps` (snapshot del objetivo al momento de loggear) / `exercise_logs.actual_reps` (integer[], reps reales por serie cargadas por el alumno, rango válido 4–25 — más laxo que el objetivo porque el alumno puede fallar una serie por debajo o hacer resistencia por encima)
- `template_exercises.measure_type` / `exercises.measure_type` / `exercise_logs.measure_type` (text, `'reps'` | `'time'`, default `'reps'`) — modo por ejercicio, elegido por el trainer al armar la rutina (no es propiedad fija del ejercicio en la biblioteca). Determina cuál par de columnas es la fuente de verdad: `target_reps`/`actual_reps` si es `'reps'`, `target_seconds`/`actual_seconds` (integer[]) si es `'time'` — el otro par queda `NULL`. Rango objetivo 5–60s, real 3–60s. En modo tiempo el peso es opcional al cargar (a diferencia de modo reps, donde sigue siendo obligatorio). El texto libre `reps` sigue sirviendo de fuente de verdad para PDF export/biblioteca/sesión manual no tocados; en modo tiempo se serializa con el carácter `″` real (U+2033), no comilla ASCII — la fuente Inter (`public/fonts/`) sí cubre ese glifo, confirmado.
- Nota: `exercise_logs_student_all` (policy RLS) no valida que `exercise_id` pertenezca a una sesión real del alumno — gap preexistente detectado, pendiente de fix (ver pendientes de seguridad)
- `video_corrections`, `messages`, `push_subscriptions` — corrección de video, chat, push

## Convenciones de código
- Server Actions viven en `actions.ts` junto a cada `page.tsx` de su sección (`app/dashboard/<seccion>/actions.ts`).
- Dos clientes de Supabase: `createClient()` (con RLS, respeta sesión del usuario) y `createAdminClient()` (service role, bypassa RLS — usar solo cuando sea necesario, ej. crear usuarios, chequear límites de plan).
- Menús contextuales (tres puntos, popovers): patrón obligatorio es **React Portal a `document.body`** + `position: fixed` calculado con `getBoundingClientRect()` + clamp a los bordes del viewport. Ver `components/trainer/ActiveStudentList.tsx` como referencia correcta. **Nunca** envolver estos menús en un ancestro con `transform` (rompe `position: fixed`).
- `components/shared/PageTransition.tsx` es intencionalmente un passthrough sin animación — no reintroducir `transform`/`animate` ahí sin probar los menús fixed después.
- **Gotcha de CSS:** las utilidades `delay-*`/`[animation-delay:Xms]` de Tailwind fijan `animation-delay`, no `transition-delay`. Si una clase de animación usa el shorthand `animation: name duration ease fill` (como `.animate-page-in`/`.animate-card-in`/`.animate-hero-reveal` en `app/globals.css`), ese shorthand fija `animation-delay: 0s` implícitamente y, al estar fuera de `@layer`, gana por especificidad sobre las utilidades de Tailwind (que sí están en `@layer utilities`) sin importar el orden en el archivo — el delay queda en 0 silenciosamente. Solución: declarar las propiedades de animación por separado (sin `animation-delay` en la clase base), dejando que la utilidad de Tailwind la controle.

## Triggers de Supabase (Database → Triggers)
- `on_exercise_log_insert` → `notify_trainer_on_log` (AFTER INSERT en `exercise_logs`) — dispara una vez por serie, no por sesión. Cuidado al modificar: puede generar notificaciones duplicadas si no se deduplica por sesión.
- `on_message_insert`, `on_video_correction_insert`, `on_video_correction_update` — notificaciones de chat y corrección de video.
- `push-notifications` (AFTER INSERT en `notifications`, tipo `http_request`) → llama a `app/api/push/send/route.ts`, que re-fetchea la fila desde la DB (evita corrupción de encoding UTF-8 del payload del webhook) y envía la push vía `web-push`.

## Deploy — antes de asumir que un bug es de código
Ya pasó que el repo se desconectó de Vercel (Settings → Git → Connected Git Repository) y estuvimos 2 semanas viendo una build vieja sin saberlo. **Si un fix no se refleja en producción, lo primero es confirmar el deploy** (hash de commit en Vercel vs. `git log -1 --format="%H"`), no asumir que el código está mal.

## Mercado Pago (suscripciones — ya deployado)
- 3 planes (`starter`/`pro`/`elite`) creados una sola vez vía `scripts/create-mp-plans.ts` (requiere `MP_ACCESS_TOKEN` de producción). Los IDs resultantes van en env vars: `MP_PLAN_ID_STARTER`, `MP_PLAN_ID_PRO`, `MP_PLAN_ID_ELITE`.
- Env vars necesarias en Vercel: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `MP_PLAN_ID_*`, `NEXT_PUBLIC_APP_URL`.
- Webhook de MP apunta a `/api/mp/webhook`, eventos `preapproval` + `payment`.
- Flujo: trainer hace clic en "Suscribirme" → se crea un `preapproval` vinculado al plan → redirect a MP → aprueba débito automático → webhook activa el plan en `profiles` (`plan` + `plan_expires_at`).
- Multi-tenancy ya está implementado y deployado (cada trainer ve solo sus propios alumnos/datos; esto es lo que sostiene los planes por cantidad de alumnos en `lib/plans.ts`).
- **⚠️ SIN PROBAR END-TO-END:** el flujo completo de pago real → webhook → actualización de `plan`/`plan_expires_at` en `profiles` nunca se testeó con un pago real. Se confirmó que el redirect a MP funciona, pero no que el webhook impacte correctamente la cuenta del trainer al aprobarse el pago. Prioridad alta antes de dar por cerrado el lanzamiento.

## Detalles de diseño (UI)
- Fondo de pantallas tipo login/registro: `linear-gradient(135deg, #F5F3EE 0%, #DDD9D0 50%, #C4BFB4 100%)` — reusar este mismo degradado en pantallas nuevas del mismo estilo, no inventar uno distinto.
- La landing (`app/page.tsx`) es oscura de punta a punta (`#0D0C14`/`#100E18` alternados por sección) y reusa los mismos *valores* de superficie que el modo oscuro del dashboard (`rgba(255,255,255,0.05)` / `rgba(255,255,255,0.08)`, ver `--card-bg`/`--card-border` en `.dark` de `app/globals.css`) — pero **a propósito no usa la clase `.dark`** ni depende del toggle de tema del dashboard. Son dos mecanismos separados: el dashboard tiene modo oscuro *togglable* por el usuario (persistido en `localStorage`, aplicado a `<html>` solo dentro de `/dashboard` vía el script anti-flash de `app/layout.tsx`); la landing es oscura *siempre*, sin toggle, sin depender de esa lógica. No fusionar ambos sistemas en el futuro — si la landing necesita más valores de color, agregarlos explícitos en `app/page.tsx`/`app/globals.css`, no extender el alcance de `.dark`.

## Idioma
Toda la UI de cara al usuario está en español (Argentina). Mensajes de commit y comentarios de código pueden ir en inglés o español indistintamente (ya mezclados en el historial).
