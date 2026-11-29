-- migration_v39: blindaje de seguridad previo a abrir el registro libre
--
-- >>> SE PUEDE APLICAR YA: compatible con la versión de `main` en producción. <<<
--
-- S1 profiles: cualquier usuario podía cambiar su role / is_admin / plan /
--    trainer_id / email (policies de UPDATE sin restricción de columnas).
-- S3 handle_new_user() confiaba en role/trainer_id de raw_user_meta_data, que
--    en un signUp público los escribe el propio usuario.
-- S4 sessions: el alumno podía cambiar trainer_id, student_id, etc.
-- S7 funciones de trigger ejecutables por RPC.
-- + textos rotos (mojibake) de notificaciones de video.
-- + re-afirma exercise_logs_student_all (ya corregida en v36).
--
-- Datos existentes: solo corrige el texto de notificaciones con mojibake.
-- Idempotente. Rollback al final. OJO: no re-correr después de v44 (recrearía
-- el puente de invitaciones que v44 elimina).

BEGIN;

-- ── S1: columnas protegidas de profiles ──────────────────────────────────────
-- SECURITY INVOKER a propósito: current_user es el rol real del que escribe.
-- service_role (server actions) y postgres (SQL Editor, funciones DEFINER,
-- acciones de FK) pasan; authenticated/anon (navegador) se controlan.
CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE
  v_protected constant text[] := ARRAY[
    'id','email','role','trainer_id','is_admin','plan','plan_expires_at',
    'trial_ends_at','mp_preapproval_id','mp_plan_key','created_at',
    'archived','trainer_notes','start_date'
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

DROP TRIGGER IF EXISTS guard_profile_columns ON public.profiles;
CREATE TRIGGER guard_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_columns();

-- Los perfiles los crea on_auth_user_created o el servidor; nunca el navegador.
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;

-- ── S3: alta de usuarios ─────────────────────────────────────────────────────
-- Siempre nace alumno sin entrenador. El servidor (service_role) promueve a
-- entrenador en registerTrainerAction y vincula en students/actions.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name, trainer_id)
  VALUES (NEW.id, NEW.email, 'student',
          left(coalesce(NEW.raw_user_meta_data->>'full_name', ''), 120), NULL);
  RETURN NEW;
END;
$$;

-- PUENTE con `main`: la invitación de Configuración (settings/actions.ts)
-- dependía de que el trigger leyera trainer_id del metadata. invited_at solo lo
-- escribe la Admin API, en un UPDATE posterior al INSERT (verificado: 5 de 5
-- invitaciones), así que acá sí es seguro vincular. v44 lo elimina.
CREATE OR REPLACE FUNCTION public.link_invited_student()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.profiles p
     SET trainer_id = t.id
    FROM public.profiles t
   WHERE p.id = NEW.id
     AND p.role = 'student'
     AND p.trainer_id IS NULL
     AND t.role = 'trainer'
     AND t.id::text = NEW.raw_user_meta_data->>'trainer_id';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_invited ON auth.users;
CREATE TRIGGER on_auth_user_invited
  AFTER UPDATE OF invited_at ON auth.users
  FOR EACH ROW
  WHEN (OLD.invited_at IS NULL AND NEW.invited_at IS NOT NULL)
  EXECUTE FUNCTION public.link_invited_student();

-- ── S4: columnas que el alumno puede tocar en sus sesiones ───────────────────
CREATE OR REPLACE FUNCTION public.guard_session_columns()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE
  v_allowed text[] := ARRAY['status','completed_at','scheduled_date','original_date'];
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
$$;

DROP TRIGGER IF EXISTS guard_session_columns ON public.sessions;
CREATE TRIGGER guard_session_columns
  BEFORE UPDATE ON public.sessions
  FOR EACH ROW EXECUTE FUNCTION public.guard_session_columns();

-- Un entrenador solo puede crear sesiones/asignaciones para SUS alumnos.
-- RESTRICTIVE: se suma (AND) a las policies permisivas existentes.
DROP POLICY IF EXISTS "sessions_insert_own_students" ON public.sessions;
CREATE POLICY "sessions_insert_own_students" ON public.sessions
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (trainer_id IS NULL OR (trainer_id = auth.uid() AND public.is_my_student(student_id)));

DROP POLICY IF EXISTS "assignments_insert_own_students" ON public.routine_assignments;
CREATE POLICY "assignments_insert_own_students" ON public.routine_assignments
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (trainer_id IS NULL OR (trainer_id = auth.uid() AND public.is_my_student(student_id)));

-- ── exercise_logs: re-afirmación de v36 ──────────────────────────────────────
DROP POLICY IF EXISTS "Student manages own logs" ON public.exercise_logs;
DROP POLICY IF EXISTS "exercise_logs_student_all" ON public.exercise_logs;
CREATE POLICY "exercise_logs_student_all" ON public.exercise_logs
  FOR ALL USING (
    student_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.sessions s JOIN public.exercises e ON e.session_id = s.id
      WHERE e.id = exercise_logs.exercise_id AND s.id = exercise_logs.session_id
        AND s.student_id = auth.uid()))
  WITH CHECK (
    student_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.sessions s JOIN public.exercises e ON e.session_id = s.id
      WHERE e.id = exercise_logs.exercise_id AND s.id = exercise_logs.session_id
        AND s.student_id = auth.uid()));

-- ── Textos rotos de video (escapes Unicode: inmune al encoding del editor) ───
CREATE OR REPLACE FUNCTION public.notify_trainer_on_video()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_student_name text;
BEGIN
  SELECT full_name INTO v_student_name FROM public.profiles WHERE id = NEW.student_id;
  INSERT INTO public.notifications (user_id, type, message, reference_id)
  VALUES (NEW.trainer_id, 'correction_submitted',
    coalesce(v_student_name, 'Tu alumno') || E' subi\u00F3 un video de "' || NEW.exercise_name
      || E'" para correcci\u00F3n', NEW.id);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_student_on_review()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'reviewed' AND OLD.status = 'pending' THEN
    INSERT INTO public.notifications (user_id, type, message, reference_id)
    VALUES (NEW.student_id, 'correction_reviewed',
      E'Tu entrenador respondi\u00F3 la correcci\u00F3n de "' || NEW.exercise_name || '"', NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

UPDATE public.notifications
   SET message = replace(message, E'\u00C3\u00B3', E'\u00F3')
 WHERE message LIKE E'%\u00C3\u00B3%';

-- ── S7: las funciones de trigger no se llaman por RPC ────────────────────────
-- (EXECUTE se valida al crear el trigger, no al dispararlo.)
-- is_my_student / my_role / my_trainer_id quedan: las usan las policies.
REVOKE EXECUTE ON FUNCTION
  public.handle_new_user(), public.link_invited_student(), public.notify_on_message(),
  public.notify_student_on_review(), public.notify_trainer_on_session_completed(),
  public.notify_trainer_on_video(), public.guard_profile_columns(), public.guard_session_columns()
FROM PUBLIC, anon, authenticated;

COMMIT;

-- VERIFICACIÓN (tiene que dar 3, 1, 0):
-- SELECT
--  (SELECT count(*) FROM pg_trigger WHERE tgname IN ('guard_profile_columns','guard_session_columns','on_auth_user_invited')) AS triggers,
--  (SELECT count(*) FROM pg_policies WHERE policyname = 'exercise_logs_student_all') AS policy_logs,
--  (SELECT count(*) FROM pg_policies WHERE policyname = 'profiles_insert') AS policy_insert;

-- ROLLBACK DE EMERGENCIA (reabre los agujeros; usar solo si algo se rompe):
-- DROP TRIGGER IF EXISTS guard_profile_columns ON public.profiles;
-- DROP TRIGGER IF EXISTS guard_session_columns ON public.sessions;
-- DROP POLICY IF EXISTS "sessions_insert_own_students" ON public.sessions;
-- DROP POLICY IF EXISTS "assignments_insert_own_students" ON public.routine_assignments;
