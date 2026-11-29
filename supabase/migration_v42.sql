-- migration_v42: perfil de onboarding, objetivos y peso real por serie
--
-- >>> SE PUEDE APLICAR YA (después de v41): solo agrega columnas y una tabla. <<<
-- Sin backfill: los logs viejos siguen usando weight_kg (máximo de la sesión).
-- Idempotente.

BEGIN;

-- Peso por serie. NULL en un elemento = serie con peso corporal.
-- weight_kg se mantiene como máximo (lo leen PDF, PRs y gráficos actuales).
ALTER TABLE public.exercise_logs ADD COLUMN IF NOT EXISTS actual_weights numeric[];
ALTER TABLE public.exercise_logs DROP CONSTRAINT IF EXISTS exercise_logs_actual_weights_check;
ALTER TABLE public.exercise_logs ADD CONSTRAINT exercise_logs_actual_weights_check CHECK (
  actual_weights IS NULL
  OR (cardinality(actual_weights) <= 20
      AND 0 <= ALL (array_remove(actual_weights, NULL))
      AND 1000 >= ALL (array_remove(actual_weights, NULL))));

-- Onboarding (experience_level, sex, birth_date, weight_kg, height_cm y
-- preferred_training_days ya existían y se reutilizan).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS fitness_goal           text,
  ADD COLUMN IF NOT EXISTS training_days_per_week smallint,
  ADD COLUMN IF NOT EXISTS session_minutes        smallint,
  ADD COLUMN IF NOT EXISTS available_equipment    text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS fitness_onboarded_at   timestamptz;
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_fitness_goal_check,
  DROP CONSTRAINT IF EXISTS profiles_fitness_ranges_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_fitness_goal_check CHECK (
    fitness_goal IS NULL OR fitness_goal IN ('hipertrofia','fuerza','recomposicion','resistencia')),
  ADD CONSTRAINT profiles_fitness_ranges_check CHECK (
    (training_days_per_week IS NULL OR training_days_per_week BETWEEN 1 AND 7)
    AND (session_minutes IS NULL OR session_minutes BETWEEN 10 AND 180)
    AND cardinality(available_equipment) <= 30);

CREATE TABLE IF NOT EXISTS public.user_goals (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id          uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind                text NOT NULL CHECK (kind IN ('lift','body_weight','consistency','custom')),
  title               text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  exercise_library_id uuid REFERENCES public.exercise_library(id) ON DELETE SET NULL,
  start_value         numeric,
  target_value        numeric,
  unit                text CHECK (unit IS NULL OR char_length(unit) <= 20),
  target_date         date,
  achieved_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS user_goals_student_idx ON public.user_goals (student_id, created_at DESC);
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_goals FROM anon;

DROP POLICY IF EXISTS "user_goals_own" ON public.user_goals;
CREATE POLICY "user_goals_own" ON public.user_goals FOR ALL TO authenticated
  USING (student_id = auth.uid()) WITH CHECK (student_id = auth.uid());
DROP POLICY IF EXISTS "user_goals_trainer_read" ON public.user_goals;
CREATE POLICY "user_goals_trainer_read" ON public.user_goals FOR SELECT TO authenticated
  USING (public.is_my_student(student_id));

COMMIT;

-- VERIFICACIÓN (1, 5, 2):
-- SELECT
--  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='exercise_logs' AND column_name='actual_weights') AS pesos,
--  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles'
--    AND column_name IN ('fitness_goal','training_days_per_week','session_minutes','available_equipment','fitness_onboarded_at')) AS perfil,
--  (SELECT count(*) FROM pg_policies WHERE tablename='user_goals') AS policies;

-- ROLLBACK: DROP TABLE public.user_goals; las columnas nuevas son inofensivas.
