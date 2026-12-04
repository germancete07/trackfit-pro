-- migration_v48.sql — Nota del alumno al entrenador, por sesión
--
-- Un alumno que cambia un ejercicio, entrena con una molestia o se saltea algo
-- no tenía dónde avisarlo. Lo reportó un alumno real: "cambié un ejercicio y no
-- sabía cómo marcarlo".
--
-- No se reusa sessions.notes: esa columna hoy va del entrenador HACIA el alumno
-- (la escribe SessionForm, la lee el alumno en su sesión). Meter el sentido
-- inverso en la misma columna mezcla dos cosas que después no se distinguen.
--
-- Idempotente: se puede re-correr.

-- 1. La columna -----------------------------------------------------------

ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS student_note text;

COMMENT ON COLUMN public.sessions.student_note IS
  'Nota libre del alumno para su entrenador sobre esta sesión. Dirección alumno → entrenador; sessions.notes es la inversa.';

-- Es texto libre escrito desde el navegador: va con tope de largo.
ALTER TABLE public.sessions DROP CONSTRAINT IF EXISTS sessions_student_note_len;
ALTER TABLE public.sessions ADD CONSTRAINT sessions_student_note_len
  CHECK (student_note IS NULL OR char_length(student_note) <= 1000);

-- 2. El guard de columnas (v39) --------------------------------------------
--
-- Bloquea toda columna que no esté en su lista blanca, así que sin esto el
-- alumno no puede escribir la columna nueva.
--
-- student_note va en la lista BASE, no en la de sesión autogestionada: el caso
-- que importa es justamente el alumno que SÍ tiene entrenador. Un independiente
-- igual puede escribirla, aunque no haya quién la lea.

CREATE OR REPLACE FUNCTION public.guard_session_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_allowed text[] := ARRAY['status','completed_at','scheduled_date','original_date','student_note'];
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  -- El entrenador dueño de la sesión conserva el control que ya tenía
  IF OLD.trainer_id IS NOT NULL AND OLD.trainer_id = auth.uid() THEN
    RETURN NEW;
  END IF;
  -- Sesión autogestionada (sin entrenador, ver v40)
  IF OLD.trainer_id IS NULL THEN
    v_allowed := v_allowed || ARRAY['name','notes'];
  END IF;
  IF (to_jsonb(NEW) - v_allowed) IS DISTINCT FROM (to_jsonb(OLD) - v_allowed) THEN
    RAISE EXCEPTION 'No se pueden modificar esos campos de la sesión'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. La notificación -------------------------------------------------------
--
-- Sin esto el entrenador no se entera de que hay una nota y tendría que entrar
-- a cada sesión por las dudas. La nota se guarda en el MISMO update que pone
-- status='completed', así que acá ya está disponible en NEW.
--
-- La dedupe por (user_id, reference_id) con DO NOTHING sigue igual: si el
-- alumno edita la nota después, no se vuelve a notificar. Es a propósito —
-- la nota se ve igual en la sesión.

CREATE OR REPLACE FUNCTION public.notify_trainer_on_session_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_student_name text;
  v_message text;
BEGIN
  -- Skip when the trainer completed the session on the student's behalf
  IF NEW.logged_by_trainer = true THEN
    RETURN NEW;
  END IF;

  IF NEW.trainer_id IS NOT NULL THEN
    SELECT p.full_name INTO v_student_name
      FROM public.profiles p WHERE p.id = NEW.student_id;

    v_message := COALESCE(v_student_name, 'Tu alumno')
      || E' registró actividad en "' || NEW.name || '"';

    IF NEW.student_note IS NOT NULL AND btrim(NEW.student_note) <> '' THEN
      v_message := v_message || ' y te dejó una nota';
    END IF;

    INSERT INTO public.notifications (user_id, type, message, reference_id)
    VALUES (NEW.trainer_id, 'session_logged', v_message, NEW.id)
    ON CONFLICT (user_id, reference_id) WHERE (type = 'session_logged') DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;
