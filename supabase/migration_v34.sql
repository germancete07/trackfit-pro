-- migration_v34: fix two bugs found while QA-testing migration_v33.sql
--
-- 1. video_corrections: schema.sql's original policies ("Student manages own
--    video corrections", "Trainer manages corrections for their students")
--    were never dropped by migration_v11 (which created new ones under
--    different names — "corrections_student", "corrections_trainer_all" —
--    instead of replacing the originals). migration_v33 only dropped the v11
--    names, so the old, relationship-blind policies were still active and
--    permissive-OR'd with the new ones, silently letting the cross-tenant
--    attack through. Drop them for real this time.
--
-- 2. notifications_trainer_insert: testing showed the EXISTS(... AND
--    p.trainer_id = auth.uid()) form nested inside an OR'd WITH CHECK
--    incorrectly rejected the legitimate case (trainer notifying their own
--    real student). Rewritten using a SECURITY DEFINER helper function,
--    the same proven pattern already used by my_trainer_id() (migration_v14)
--    to sidestep RLS-subquery evaluation issues entirely.

-- ── 1. video_corrections — drop the real leftover policies ──────────────────

DROP POLICY IF EXISTS "Student manages own video corrections" ON public.video_corrections;
DROP POLICY IF EXISTS "Trainer manages corrections for their students" ON public.video_corrections;

-- ── 2. notifications — SECURITY DEFINER helper + rewritten policy ───────────

CREATE OR REPLACE FUNCTION public.is_my_student(target_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = target_id AND trainer_id = auth.uid()
  )
$$;

DROP POLICY IF EXISTS "notifications_trainer_insert" ON public.notifications;

CREATE POLICY "notifications_trainer_insert" ON public.notifications
  FOR INSERT WITH CHECK (
    user_id = auth.uid()                    -- self-notify
    OR public.is_my_student(user_id)        -- I'm the trainer, user_id is my real student
    OR user_id = public.my_trainer_id()     -- I'm the student, user_id is my real trainer
  );
