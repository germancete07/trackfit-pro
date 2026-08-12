-- migration_v38: dashboard oscuro por default (theme_preference)
--
-- Contexto: se decidió que el dashboard debe arrancar en modo oscuro para
-- cualquier usuario sin preferencia guardada, mismo criterio que la landing
-- (ver specs/template-form-redesign.md, sección "0.2 Dashboard arranca en
-- oscuro por default" y "0.3 Hallazgo posterior a la aprobación inicial").
--
-- Hallazgo que motiva esta migración: `theme_preference` nunca es NULL.
-- migration_v10 le puso DEFAULT 'system' a la columna, y ADD COLUMN ...
-- DEFAULT en Postgres también rellena las filas existentes con ese valor —
-- no las deja en NULL. Ningún flujo de creación de perfil (trigger
-- handle_new_user() en schema.sql, registerTrainerAction,
-- createStudentAction, inviteStudentAction) pisa este campo al crear la
-- fila, así que toda cuenta, vieja o nueva, cae siempre en el DEFAULT de
-- columna. Un fix solo del lado de la app (`profile.theme_preference ??
-- "dark"`) nunca se dispara porque el valor que llega jamás es
-- null/undefined — siempre es 'system'. La causa raíz está acá, en la
-- columna, no en el código que la lee.
--
-- Riesgo aceptado explícitamente por el dueño del producto, con evidencia
-- real en mano antes de decidir (ver spec): "Sistema" es una opción
-- real y seleccionable en Configuración (components/shared/ThemeToggle.tsx,
-- selector de 3 vías Claro/Sistema/Oscuro) — a nivel de DB no se puede
-- distinguir una fila en 'system' porque el usuario nunca abrió
-- Configuración de una fila en 'system' porque la eligió a propósito.
-- Verificado en producción antes de este backfill: 17 filas totales en
-- profiles, 15 en 'system' (12 alumnos, 3 entrenadores), 1 en 'light', 1 en
-- 'dark'. Justificación registrada: la preferencia de tema es trivialmente
-- reversible por el propio usuario (dos clics en Configuración), y la base
-- de usuarios actual es chica y mayormente conocida (proyecto en beta) — el
-- riesgo de pisar una elección real de "Sistema" es bajo y de costo
-- insignificante si ocurre.
--
-- El CHECK constraint existente (theme_preference IN ('light','dark',
-- 'system')) no cambia — 'dark' ya es un valor válido, no hace falta
-- tocarlo.
--
-- Idempotencia: el ALTER COLUMN SET DEFAULT es naturalmente idempotente
-- (correrlo de nuevo deja el mismo DEFAULT). El UPDATE de backfill NO lo es
-- en el tiempo, aunque lo parezca a primera vista.
--
-- ⚠️ NO RE-CORRER este archivo una vez que haya pasado tiempo desde su
-- primera aplicación. Es seguro re-correrlo inmediatamente después (misma
-- sesión, sin nada de por medio) porque en ese momento no puede existir
-- todavía ninguna fila en 'system' que sea una elección real posterior a
-- esta migración. Pero pasado ese momento, con el DEFAULT ya en 'dark',
-- cualquier fila en 'system' que aparezca después SOLO puede ser un usuario
-- que entró a Configuración y la eligió a propósito — el UPDATE de este
-- archivo la pisaría en silencio, sin distinguirla, si se vuelve a correr.
-- Mismo tipo de susto que ya tuvimos antes con una migración vieja
-- re-aplicada sin pensarlo (ver nota de idempotencia en la skill
-- supabase-migration sobre el mismatch de nombre en v33) — este archivo es
-- de un solo uso real, no un script repetible.

-- 1. Backfill de filas existentes: 'system' (indistinguible de "nunca tocó
--    Configuración" al momento de esta migración) -> 'dark'.
UPDATE profiles
  SET theme_preference = 'dark'
  WHERE theme_preference = 'system';

-- 2. Causa raíz: cuentas nuevas nacen directo en 'dark', no en 'system'.
ALTER TABLE profiles
  ALTER COLUMN theme_preference SET DEFAULT 'dark';
