-- migration_v32: fix duplicate "session_logged" notifications
--
-- Root cause: on_exercise_log_insert fired notify_trainer_on_log() once per ROW
-- inserted into exercise_logs. A session with 40 sets logged 40 identical
-- notifications instead of 1. The 30-second dedup guard added in
-- fix_encoding_trigger.sql only narrows the window, it doesn't eliminate the
-- bug (a student taking >30s between sets still gets duplicates).
--
-- Fix: move the notification to fire once per SESSION, when sessions.status
-- transitions to 'completed' (both the student "finish session" flow and the
-- trainer "log on behalf of student" flow update this column exactly once
-- per completion). Add a unique partial index as a hard safety net so this
-- class of bug can never produce duplicate rows again, regardless of trigger
-- logic changes in the future.

-- ── 1. Drop the old per-row trigger ─────────────────────────────────────────
DROP TRIGGER IF EXISTS on_exercise_log_insert ON public.exercise_logs;
DROP FUNCTION IF EXISTS public.notify_trainer_on_log();

-- ── 2. New function: fires from the sessions row itself ────────────────────
CREATE OR REPLACE FUNCTION public.notify_trainer_on_session_completed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $func$
DECLARE
  v_student_name text;
BEGIN
  -- Skip when the trainer completed the session on the student's behalf
  IF NEW.logged_by_trainer = true THEN
    RETURN NEW;
  END IF;

  IF NEW.trainer_id IS NOT NULL THEN
    SELECT p.full_name INTO v_student_name
      FROM public.profiles p WHERE p.id = NEW.student_id;

    INSERT INTO public.notifications (user_id, type, message, reference_id)
    VALUES (
      NEW.trainer_id,
      'session_logged',
      COALESCE(v_student_name, 'Tu alumno') || E' registró actividad en "' || NEW.name || '"',
      NEW.id
    )
    ON CONFLICT (user_id, reference_id) WHERE (type = 'session_logged') DO NOTHING;
  END IF;

  RETURN NEW;
END;
$func$;

-- ── 3. Fires once: only on the transition INTO 'completed' ─────────────────
CREATE TRIGGER on_session_completed
  AFTER UPDATE OF status ON public.sessions
  FOR EACH ROW
  WHEN (NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed')
  EXECUTE PROCEDURE public.notify_trainer_on_session_completed();

-- ── 4. Clean up existing duplicate notifications ────────────────────────────
-- Keep the earliest notification per (user_id, reference_id) for
-- type = 'session_logged', delete the rest.
DELETE FROM public.notifications n
WHERE n.type = 'session_logged'
  AND n.id NOT IN (
    SELECT DISTINCT ON (user_id, reference_id) id
    FROM public.notifications
    WHERE type = 'session_logged'
    ORDER BY user_id, reference_id, created_at ASC
  );

-- ── 5. Unique partial index: hard safety net against future duplicates ─────
CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_session_logged
  ON public.notifications (user_id, reference_id)
  WHERE type = 'session_logged';
