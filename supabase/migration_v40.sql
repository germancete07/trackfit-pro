-- migration_v40: modo independiente — trainer_id opcional
--
-- >>> SE PUEDE APLICAR YA (después de v39): no cambia ninguna fila. <<<
--
-- Un alumno con profiles.trainer_id = NULL gestiona filas propias con
-- trainer_id = NULL. Vincularse después = setear profiles.trainer_id desde el
-- servidor; el historial queda y el entrenador lo lee por is_my_student().
--
-- FKs: ON DELETE CASCADE -> SET NULL. Antes, borrar un entrenador borraba en
-- cascada todo el historial de sus alumnos.
-- Idempotente. Datos existentes: sin cambios.

BEGIN;

ALTER TABLE public.sessions            ALTER COLUMN trainer_id DROP NOT NULL;
ALTER TABLE public.routine_assignments ALTER COLUMN trainer_id DROP NOT NULL;
ALTER TABLE public.session_templates   ALTER COLUMN trainer_id DROP NOT NULL;
ALTER TABLE public.training_days       ALTER COLUMN trainer_id DROP NOT NULL;
ALTER TABLE public.body_measurements   ALTER COLUMN trainer_id DROP NOT NULL;
ALTER TABLE public.progress_photos     ALTER COLUMN trainer_id DROP NOT NULL;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['sessions','routine_assignments','session_templates',
                           'training_days','body_measurements','progress_photos'] LOOP
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', t, t || '_trainer_id_fkey');
    EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (trainer_id)
                    REFERENCES public.profiles(id) ON DELETE SET NULL', t, t || '_trainer_id_fkey');
  END LOOP;
END $$;

-- ── sessions ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "sessions_self_insert" ON public.sessions;
CREATE POLICY "sessions_self_insert" ON public.sessions
  FOR INSERT TO authenticated WITH CHECK (
    student_id = auth.uid() AND trainer_id IS NULL AND logged_by_trainer = false
    AND public.my_role() = 'student' AND public.my_trainer_id() IS NULL
    AND (assignment_id IS NULL OR EXISTS (
      SELECT 1 FROM public.routine_assignments a
      WHERE a.id = assignment_id AND a.student_id = auth.uid() AND a.trainer_id IS NULL)));

DROP POLICY IF EXISTS "sessions_self_delete" ON public.sessions;
CREATE POLICY "sessions_self_delete" ON public.sessions
  FOR DELETE TO authenticated USING (
    student_id = auth.uid() AND trainer_id IS NULL AND status <> 'completed');

DROP POLICY IF EXISTS "sessions_trainer_reads_self_managed" ON public.sessions;
CREATE POLICY "sessions_trainer_reads_self_managed" ON public.sessions
  FOR SELECT TO authenticated USING (trainer_id IS NULL AND public.is_my_student(student_id));

-- ── exercises ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "exercises_self_all" ON public.exercises;
CREATE POLICY "exercises_self_all" ON public.exercises
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = exercises.session_id
                 AND s.student_id = auth.uid() AND s.trainer_id IS NULL))
  WITH CHECK (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = exercises.session_id
                 AND s.student_id = auth.uid() AND s.trainer_id IS NULL));

DROP POLICY IF EXISTS "exercises_trainer_reads_self_managed" ON public.exercises;
CREATE POLICY "exercises_trainer_reads_self_managed" ON public.exercises
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.sessions s WHERE s.id = exercises.session_id
      AND s.trainer_id IS NULL AND public.is_my_student(s.student_id)));

-- ── routine_assignments (la escritura del alumno va en v41) ──────────────────
DROP POLICY IF EXISTS "assignments_trainer_reads_self_managed" ON public.routine_assignments;
CREATE POLICY "assignments_trainer_reads_self_managed" ON public.routine_assignments
  FOR SELECT TO authenticated USING (trainer_id IS NULL AND public.is_my_student(student_id));

-- ── body_measurements ────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "measurements_self_insert" ON public.body_measurements;
CREATE POLICY "measurements_self_insert" ON public.body_measurements
  FOR INSERT TO authenticated WITH CHECK (
    student_id = auth.uid() AND trainer_id IS NULL AND public.my_trainer_id() IS NULL);

DROP POLICY IF EXISTS "measurements_self_update" ON public.body_measurements;
CREATE POLICY "measurements_self_update" ON public.body_measurements
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid() AND trainer_id IS NULL)
  WITH CHECK (student_id = auth.uid() AND trainer_id IS NULL);

DROP POLICY IF EXISTS "measurements_self_delete" ON public.body_measurements;
CREATE POLICY "measurements_self_delete" ON public.body_measurements
  FOR DELETE TO authenticated USING (student_id = auth.uid() AND trainer_id IS NULL);

DROP POLICY IF EXISTS "measurements_trainer_reads_self_managed" ON public.body_measurements;
CREATE POLICY "measurements_trainer_reads_self_managed" ON public.body_measurements
  FOR SELECT TO authenticated USING (trainer_id IS NULL AND public.is_my_student(student_id));

COMMIT;

-- VERIFICACIÓN (6, 6):
-- SELECT
--  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND column_name='trainer_id' AND is_nullable='YES'
--     AND table_name IN ('sessions','routine_assignments','session_templates','training_days','body_measurements','progress_photos')) AS opcionales,
--  (SELECT count(*) FROM pg_constraint WHERE contype='f' AND confdeltype='n' AND conname IN
--     ('sessions_trainer_id_fkey','routine_assignments_trainer_id_fkey','session_templates_trainer_id_fkey',
--      'training_days_trainer_id_fkey','body_measurements_trainer_id_fkey','progress_photos_trainer_id_fkey')) AS fks;

-- ROLLBACK: DROP POLICY de las 9 de arriba. Mientras no haya filas con
-- trainer_id NULL, también se puede volver con ALTER COLUMN ... SET NOT NULL.
