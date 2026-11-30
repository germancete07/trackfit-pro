-- migration_v45: origen del alta (embudo) y protección de esa columna
--
-- >>> SE PUEDE APLICAR YA (después de v44): agrega una columna y hace un <<<
-- >>> backfill determinístico sobre filas existentes.                   <<<
--
-- Para qué: cuando se abra el alta libre (Fase 2) vamos a necesitar separar
-- quién llegó solo de quién entró invitado por su entrenador. Sin esto, una vez
-- mezcladas las altas ya no se puede reconstruir.
--
-- Backfill: hoy todos los alumnos llegaron por invitación y todos los
-- entrenadores se registraron solos, así que el origen es deducible sin
-- ambigüedad. Los alumnos sin entrenador quedan en NULL (hoy no hay ninguno).
--
-- Límite conocido: "tiene entrenador" sólo implica "llegó invitado" para las
-- filas que existen hoy. Cuando se abra el alta libre, alguien puede anotarse
-- solo y vincularse a un entrenador después, y ahí la deducción sería falsa.
-- Por eso de acá en más el origen se escribe en el alta, y este backfill nunca
-- vuelve a tocar esas filas: sólo completa las que están en NULL.
--
-- Idempotente.

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS signup_source text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_signup_source_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_signup_source_check CHECK (
    signup_source IS NULL OR signup_source IN ('self', 'trainer_invite'));

-- Backfill sólo de lo que todavía está en NULL, para que re-correr no pise nada.
UPDATE public.profiles
   SET signup_source = 'self'
 WHERE signup_source IS NULL AND role = 'trainer';

UPDATE public.profiles
   SET signup_source = 'trainer_invite'
 WHERE signup_source IS NULL AND role = 'student' AND trainer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS profiles_signup_source_idx
  ON public.profiles (signup_source, created_at DESC)
  WHERE signup_source IS NOT NULL;

-- `signup_source` es procedencia, no preferencia: el dueño de la cuenta no
-- puede reescribirla. Se suma a la lista protegida de v39 (el resto del cuerpo
-- de la función queda igual).
CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE
  v_protected constant text[] := ARRAY[
    'id','email','role','trainer_id','is_admin','plan','plan_expires_at',
    'trial_ends_at','mp_preapproval_id','mp_plan_key','created_at',
    'archived','trainer_notes','start_date','signup_source'
  ];
  v_trainer_allowed constant text[] := ARRAY['trainer_notes','start_date','archived'];
  v_old jsonb := to_jsonb(OLD);
  v_new jsonb := to_jsonb(NEW);
  v_col text;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF OLD.id = auth.uid() THEN
    FOREACH v_col IN ARRAY v_protected LOOP
      IF v_new -> v_col IS DISTINCT FROM v_old -> v_col THEN
        RAISE EXCEPTION 'No se puede modificar el campo % del perfil', v_col
          USING ERRCODE = '42501';
      END IF;
    END LOOP;
    RETURN NEW;
  END IF;

  -- Entrenador editando a un alumno suyo (la policy ya validó la pertenencia)
  IF (v_new - v_trainer_allowed) IS DISTINCT FROM (v_old - v_trainer_allowed) THEN
    RAISE EXCEPTION 'No se pueden modificar esos campos del alumno'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.guard_profile_columns() FROM PUBLIC, anon, authenticated;

COMMIT;

-- VERIFICACIÓN (1, 1, 0, true):
-- SELECT
--  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public'
--     AND table_name='profiles' AND column_name='signup_source') AS columna,
--  (SELECT count(*) FROM pg_indexes WHERE schemaname='public'
--     AND indexname='profiles_signup_source_idx') AS indice,
--  (SELECT count(*) FROM public.profiles WHERE signup_source IS NULL
--     AND (role='trainer' OR trainer_id IS NOT NULL)) AS sin_origen,
--  (SELECT pg_get_functiondef(oid) LIKE '%signup_source%' FROM pg_proc
--     WHERE proname='guard_profile_columns') AS protegida;

-- ROLLBACK:
-- ALTER TABLE public.profiles DROP COLUMN IF EXISTS signup_source;
-- (y re-aplicar la función guard_profile_columns de migration_v39.sql)
