-- migration_v36: exercise_logs — validate exercise_id/session_id against a
-- real session owned by the student, not just student_id = auth.uid().
--
-- Found during security-rls-review while QA-testing migration_v35 (reps por
-- serie): a student can upsert an exercise_logs row with student_id = their
-- own id, but exercise_id/session_id pointing at ANOTHER student's session.
-- Neither existing policy checked that — being "me" was sufficient, the row
-- being inserted was never cross-validated against a session that's actually
-- mine. Confirmed reproducible with two throwaway students (same trainer),
-- both with the legacy shape (weight_kg/completed_sets) and the new one
-- (target_reps/actual_reps) — the gap predates migration_v35 and is
-- unrelated to it.
--
-- Same double-policy trap as video_corrections in migration_v33/v34: two
-- permissive policies grant the same (incomplete) student-write permission —
-- "Student manages own logs" (schema.sql, original) and
-- "exercise_logs_student_all" (migration_v11.sql). Postgres OR's permissive
-- policies together, so fixing only one would leave the gap open via the
-- other. Both are dropped here and replaced by a single policy.
--
-- Does NOT touch "exercise_logs_trainer_select" (migration_v11, trainer
-- reads their students' logs — already scoped via sessions.trainer_id) or
-- "Trainer manages logs for their students" (migration_v29, trainer logs on
-- a student's behalf when logged_by_trainer = true, scoped via
-- profiles.trainer_id) — both already validate correctly and are unrelated
-- to this gap. Also irrelevant to the trainer's manual-session/log-on-behalf
-- flows (trainerLogSessionAction, trainerCreateManualSessionAction), which
-- write via createAdminClient() and bypass RLS entirely.

DROP POLICY IF EXISTS "Student manages own logs" ON public.exercise_logs;
DROP POLICY IF EXISTS "exercise_logs_student_all" ON public.exercise_logs;

CREATE POLICY "exercise_logs_student_all" ON public.exercise_logs
  FOR ALL USING (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      JOIN public.exercises e ON e.session_id = s.id
      WHERE e.id = exercise_logs.exercise_id
        AND s.id = exercise_logs.session_id
        AND s.student_id = auth.uid()
    )
  )
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      JOIN public.exercises e ON e.session_id = s.id
      WHERE e.id = exercise_logs.exercise_id
        AND s.id = exercise_logs.session_id
        AND s.student_id = auth.uid()
    )
  );
