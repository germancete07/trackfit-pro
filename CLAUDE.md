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
- `sessions` — sesiones de entrenamiento programadas (status: pending/active/completed). Dos columnas de texto libre con direcciones opuestas: **`notes`** la escribe el entrenador para el alumno, **`student_note`** (v48) la deja el alumno para su entrenador. No mezclarlas. `student_note` está en la lista blanca del guard y el trigger de sesión completada la menciona en la notificación si está cargada al momento de cerrar.
- `exercise_logs` — **una fila por ejercicio, alumno y sesión** (`UNIQUE(exercise_id, student_id)`); las series van en arrays (`actual_reps`, `actual_seconds`, `actual_weights` desde v42). `weight_kg` = máximo de la sesión.
- `session_templates` / `routine_assignments` — rutinas y su asignación a alumnos, con días y ejercicios
- `notifications` — insertadas por triggers SQL (ver abajo), consumidas por `NotificationBell.tsx` / `NotificationsView.tsx`
- `template_exercises.target_reps` / `exercises.target_reps` (integer[], nullable) — objetivo de reps por serie, estructurado. `NULL` en rutinas creadas antes de migration_v35 (sin backfill); la UI hace fallback parseando el `reps` de texto libre con `lib/repsParsing.ts`. Rango válido 1–30 (`REPS_RANGE` en `lib/repsParsing.ts`).
- `exercise_logs.target_reps` (snapshot del objetivo al momento de loggear) / `exercise_logs.actual_reps` (integer[], reps reales por serie cargadas por el alumno, mismo rango)
- `template_exercises.measure_type` / `exercises.measure_type` / `exercise_logs.measure_type` (text, `'reps'` | `'time'`, default `'reps'`) — modo por ejercicio, elegido por el trainer al armar la rutina (no es propiedad fija del ejercicio en la biblioteca). Determina cuál par de columnas es la fuente de verdad: `target_reps`/`actual_reps` si es `'reps'`, `target_seconds`/`actual_seconds` (integer[]) si es `'time'` — el otro par queda `NULL`. Rango 3–300s (`SECONDS_RANGE`). En modo tiempo el peso es opcional al cargar (a diferencia de modo reps, donde sigue siendo obligatorio). El texto libre `reps` sigue sirviendo de fuente de verdad para PDF export/biblioteca/sesión manual no tocados; en modo tiempo se serializa con el carácter `″` real (U+2033), no comilla ASCII — la fuente Inter (`public/fonts/`) sí cubre ese glifo, confirmado.
- `exercise_logs_student_all` valida que ejercicio y sesión sean del alumno (migration_v36, re-afirmada en v39). Regresión: `npm run test:db`.
- `video_corrections`, `messages`, `push_subscriptions` — corrección de video, chat, push

## Convenciones de código
- Server Actions viven en `actions.ts` junto a cada `page.tsx` de su sección (`app/dashboard/<seccion>/actions.ts`).
- Dos clientes de Supabase: `createClient()` (con RLS, respeta sesión del usuario) y `createAdminClient()` (service role, bypassa RLS — usar solo cuando sea necesario, ej. crear usuarios, chequear límites de plan).
- `createAdminClient()` tira `SupabaseAdminConfigError` nombrando la env var que falta (sólo el nombre, nunca el valor). En un Server Action una excepción sin capturar cae en `app/error.tsx` ("Algo salió mal") y no deja rastro útil: capturala con `isSupabaseAdminConfigError()` y devolvé un error del formulario, como hace `app/register/actions.ts`.
- **Env vars en Vercel: Production y Preview son targets separados.** Ya pasó que `SUPABASE_SERVICE_ROLE_KEY` estaba sólo en Production y el registro moría en todos los Previews (el login seguía andando porque sólo usa las claves públicas). Al agregar una variable nueva, marcá todos los targets que la necesiten.
- Menús contextuales (tres puntos, popovers): patrón obligatorio es **React Portal a `document.body`** + `position: fixed` calculado con `getBoundingClientRect()` + clamp a los bordes del viewport. Ver `components/trainer/ActiveStudentList.tsx` como referencia correcta. **Nunca** envolver estos menús en un ancestro con `transform` (rompe `position: fixed`).
- `components/shared/PageTransition.tsx` es intencionalmente un passthrough sin animación — no reintroducir `transform`/`animate` ahí sin probar los menús fixed después.
- **Gotcha de CSS:** las utilidades `delay-*`/`[animation-delay:Xms]` de Tailwind fijan `animation-delay`, no `transition-delay`. Si una clase de animación usa el shorthand `animation: name duration ease fill` (como `.animate-page-in`/`.animate-card-in`/`.animate-hero-reveal` en `app/globals.css`), ese shorthand fija `animation-delay: 0s` implícitamente y, al estar fuera de `@layer`, gana por especificidad sobre las utilidades de Tailwind (que sí están en `@layer utilities`) sin importar el orden en el archivo — el delay queda en 0 silenciosamente. Solución: declarar las propiedades de animación por separado (sin `animation-delay` en la clase base), dejando que la utilidad de Tailwind la controle.

- Fechas de calendario ("hoy", semanas): siempre `lib/dates.ts` (hora argentina). Nunca `toISOString().split("T")[0]` para "hoy": desde las 21 h da mañana.
- Volumen, récords, rachas y 1RM: solo `lib/metrics.ts` (puro). Datos del panel: `lib/progressData.ts` (`ProgressData`, serializable). Estado del registro de series: `lib/trainingLog.ts` + `components/training/useSessionLog.ts` (guardado con reintento y borrador en localStorage; solo lo no sincronizado pisa al servidor).
- `actual_reps`/`actual_seconds`/`actual_weights` van alineados por serie, con `null` en las no tildadas; peso `null` = peso corporal.
- Navegación por rol: `components/shared/navLinks.ts`. Mientras se entrena, `body.training-active` oculta la navegación en celular.
- Descanso: `TimerContext` guarda la hora de fin (no una cuenta regresiva).
- Fotos de progreso: `progress_photos.photo_url` guarda el **path** del bucket; mostrar con `withSignedPhotoUrls` (`lib/progressPhotos.ts`).
- Admin = solo `profiles.is_admin`. Los usuarios nuevos nacen `student` sin entrenador (`handle_new_user`, v39); rol y `trainer_id` los asigna el servidor, nunca el metadata.
- Alumno independiente: `role='student'`, `trainer_id=NULL`; sus sesiones/asignaciones/medidas también llevan `trainer_id NULL` (v40/v41).
- Rutinas oficiales (biblioteca pública): `session_templates` con `is_official` y `trainer_id NULL`. Se ven sólo con `is_published` también en true (`templates_official_read`). **No hay policy que deje escribirlas**: se editan en `scripts/official-routines.mjs`, se validan y generan con `node scripts/build-official-routines.mjs` → `supabase/seed_official_routines.sql` (no es migración, se re-corre; no editarlo a mano). Criterios: `specs/rutinas-oficiales-criterios.md`. Volumen semanal: `node scripts/test-migrations.mjs --volumen` y se publican desde `/dashboard/routines/official`, que gatea por `is_admin` y escribe con el cliente admin. Ahí la autorización la hace la acción, no la base.
- La autoasignación (`selfAssignRoutineAction`) sí escribe con el cliente del usuario: las policies de v40/v41 ya definen qué puede un independiente. Si alguna vez hiciera falta el service role ahí, es señal de que la policy está mal.
- Dos altas distintas en `app/register/actions.ts`. `registerTrainerAction` usa `admin.createUser` con `email_confirm: true` (sin verificación, es el flujo viejo). `registerStudentAction` usa `supabase.auth.signUp` con el cliente público, que es lo único que dispara el mail de verificación. Respuesta siempre igual exista o no el email, para que no se pueda averiguar quién está registrado: Supabase devuelve un usuario con `identities: []` en vez de un error.
- `profiles.signup_source` (`'self'` | `'trainer_invite'`, v45) lo escribe el servidor en el alta; está en la lista del guard, así que el usuario no puede cambiarlo.
- Contacto del entrenador: `lib/coach.ts` arma los links de WhatsApp e Instagram desde `NEXT_PUBLIC_COACH_WHATSAPP` y `NEXT_PUBLIC_COACH_INSTAGRAM`. Si falta una, ese botón no se muestra; si faltan las dos, no se renderiza nada. El mensaje lo envía el usuario desde su app: TrackFit no manda nada. En el pedido de asesoramiento viajan sólo nombre de pila y objetivo; en el reporte, la pantalla y un resumen del navegador. `lucide-react` v1 ya no trae íconos de marcas: para Instagram se usa `AtSign`.
- Onboarding del alumno independiente: `/dashboard/onboarding/fitness`. El dashboard lo redirige ahí mientras `fitness_onboarded_at` sea NULL y no tenga entrenador. Guarda las columnas de v42 con el cliente del usuario: ninguna está en la lista del guard. **`saveFitnessProfileAction` no lleva `revalidatePath`**: revalidar refresca la ruta actual, que es el propio wizard, y su guard (`si fitness_onboarded_at, redirect a /dashboard`) se cumple recién guardado, así que expulsa antes de mostrar la recomendación. Regla general: un Server Action llamado desde una página con guard de "ya lo hiciste" no puede revalidar su propia ruta; que refresque el cliente al salir.
- Recomendación de rutinas: **las candidatas salen siempre de `lib/recommend.ts`**, que es puro y determinístico. Gemini (`app/api/ai/onboarding/route.ts`, SDK `@google/genai`) sólo reescribe el porqué y nunca agrega una rutina que las reglas no eligieron. Sin `GEMINI_API_KEY`, con la cuota agotada o si el modelo falla, responde igual con `source: "rules"`. Cuota diaria por `consume_ai_quota` (v43): 3 por usuario, 300 global, consumida **antes** de llamar al modelo. Env: `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`). Los nombres de modelo caducan: `gemini-2.5-flash` empezó a devolver 404 ("no longer available to new users") y la recomendación cayó a reglas sin que se notara en la UI. Si `source` viene `"rules"` con la key cargada, mirá los logs de `/api/ai/onboarding` antes que nada.
- Límite de intentos: `consumeRateLimit(bucket, limit)` de `lib/rateLimit.ts` sobre `consume_rate_limit` (v46). Guarda un **hash** de la IP, nunca la IP. Falla **abierto**: si no hay IP o la base no responde, deja pasar.
- Configuración de Supabase que el código da por hecha: **Authentication → Email → Confirm email prendido** (sin eso el alta libre no verifica nada; el código lo detecta y lo avisa por log) y cada origen usado en `emailRedirectTo` cargado en **URL Configuration → Redirect URLs**, incluidos los Previews de Vercel.
- Verificación: `npm run typecheck`, `npm run lint`, `npm run test:logic`, `python scripts/find-emoji.py`, `npm run test:db` (migraciones + RLS en Postgres embebido), `npm run build`.

## Triggers de Supabase (Database → Triggers)
- `on_session_completed` → `notify_trainer_on_session_completed` (AFTER UPDATE OF status en `sessions`) — deduplicada por sesión con `uq_notifications_session_logged`. (El viejo `on_exercise_log_insert` ya no existe.)
- `guard_profile_columns` / `guard_session_columns` (v39) — bloquean desde el navegador los cambios de columnas sensibles (`role`, `is_admin`, `plan`, `trainer_id`…). **Toda columna sensible nueva en `profiles` hay que sumarla a la lista del guard.** El servidor (service_role) no está limitado.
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
- Tokens semánticos en `app/globals.css` + `tailwind.config.ts` (`bg-canvas`, `bg-surface`, `border-line`, `text-ink`, `text-ink-muted`, `bg-accent-fill`, `text-accent`…). En componentes nuevos usarlos en vez de hex o `gray-*`. Las superficies oscuras casi no contrastan: toda elevación lleva borde.
- Íconos: `lucide-react`, sin emojis. Cifras (pesos, reps, tiempos): `tabular-nums`. Controles táctiles ≥ 44px.
- Fondo de pantallas tipo login/registro: `linear-gradient(135deg, #F5F3EE 0%, #DDD9D0 50%, #C4BFB4 100%)` — reusar este mismo degradado en pantallas nuevas del mismo estilo, no inventar uno distinto.
- La landing (`app/page.tsx`) es oscura siempre, con colores explícitos y **sin** `.dark` ni los tokens del dashboard: son dos mecanismos separados, no fusionarlos. Las capturas de `public/landing/` son pantallas reales con datos de ejemplo: regenerarlas si cambia la UI. El CTA de registro libre se activa con `NEXT_PUBLIC_SELF_SIGNUP=open` (Fase 3).

## Idioma
Toda la UI de cara al usuario está en español (Argentina). Mensajes de commit y comentarios de código pueden ir en inglés o español indistintamente (ya mezclados en el historial).
