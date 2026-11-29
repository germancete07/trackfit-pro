-- migration_v41: biblioteca pública de rutinas oficiales
--
-- >>> SE PUEDE APLICAR YA (después de v40): agrega columnas, no carga rutinas. <<<
-- El seed de las 12 rutinas es de la Fase 3.
--
-- Una rutina oficial = session_templates con is_official = true y trainer_id NULL.
-- Solo service_role / SQL Editor las crean: ninguna policy permite escribirlas.
-- Idempotente.

BEGIN;

ALTER TABLE public.session_templates
  ADD COLUMN IF NOT EXISTS is_official      boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_published     boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS slug             text,
  ADD COLUMN IF NOT EXISTS goal             text,
  ADD COLUMN IF NOT EXISTS level            text,
  ADD COLUMN IF NOT EXISTS days_per_week    smallint,
  ADD COLUMN IF NOT EXISTS duration_minutes smallint,
  ADD COLUMN IF NOT EXISTS default_weeks    smallint,
  ADD COLUMN IF NOT EXISTS equipment        text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.session_templates
  DROP CONSTRAINT IF EXISTS session_templates_official_check,
  DROP CONSTRAINT IF EXISTS session_templates_goal_check,
  DROP CONSTRAINT IF EXISTS session_templates_level_check,
  DROP CONSTRAINT IF EXISTS session_templates_ranges_check;
ALTER TABLE public.session_templates
  -- is_official con trainer_id es imposible: un entrenador no puede "oficializar" la suya
  ADD CONSTRAINT session_templates_official_check CHECK (
    NOT is_official OR (trainer_id IS NULL AND slug IS NOT NULL AND goal IS NOT NULL
      AND level IS NOT NULL AND days_per_week IS NOT NULL)),
  ADD CONSTRAINT session_templates_goal_check CHECK (
    goal IS NULL OR goal IN ('hipertrofia','fuerza','recomposicion','resistencia')),
  ADD CONSTRAINT session_templates_level_check CHECK (
    level IS NULL OR level IN ('beginner','intermediate','advanced')),
  ADD CONSTRAINT session_templates_ranges_check CHECK (
    (days_per_week IS NULL OR days_per_week BETWEEN 1 AND 7)
    AND (duration_minutes IS NULL OR duration_minutes BETWEEN 10 AND 180)
    AND (default_weeks IS NULL OR default_weeks BETWEEN 1 AND 24));

CREATE UNIQUE INDEX IF NOT EXISTS session_templates_official_slug_uniq
  ON public.session_templates (slug) WHERE is_official;
CREATE INDEX IF NOT EXISTS session_templates_official_filter_idx
  ON public.session_templates (goal, level, days_per_week) WHERE is_official AND is_published;

-- ── Lectura para cualquier usuario logueado ──────────────────────────────────
DROP POLICY IF EXISTS "templates_official_read" ON public.session_templates;
CREATE POLICY "templates_official_read" ON public.session_templates
  FOR SELECT TO authenticated USING (is_official AND is_published);

DROP POLICY IF EXISTS "routine_days_official_read" ON public.routine_days;
CREATE POLICY "routine_days_official_read" ON public.routine_days
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.session_templates st
    WHERE st.id = routine_days.template_id AND st.is_official AND st.is_published));

DROP POLICY IF EXISTS "template_exercises_official_read" ON public.template_exercises;
CREATE POLICY "template_exercises_official_read" ON public.template_exercises
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.session_templates st
    WHERE st.id = template_exercises.template_id AND st.is_official AND st.is_published));

-- ── Autoasignación: solo sin entrenador y solo de rutinas oficiales ──────────
DROP POLICY IF EXISTS "assignments_self_insert" ON public.routine_assignments;
CREATE POLICY "assignments_self_insert" ON public.routine_assignments
  FOR INSERT TO authenticated WITH CHECK (
    student_id = auth.uid() AND trainer_id IS NULL
    AND public.my_role() = 'student' AND public.my_trainer_id() IS NULL
    AND EXISTS (SELECT 1 FROM public.session_templates st
                WHERE st.id = template_id AND st.is_official AND st.is_published));

DROP POLICY IF EXISTS "assignments_self_update" ON public.routine_assignments;
CREATE POLICY "assignments_self_update" ON public.routine_assignments
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid() AND trainer_id IS NULL)
  WITH CHECK (student_id = auth.uid() AND trainer_id IS NULL);

-- ── Equipamiento normalizado de la biblioteca de ejercicios ──────────────────
-- Columna GENERADA: no toca el texto original y queda sincronizada sola.
CREATE OR REPLACE FUNCTION public.normalize_equipment(p_text text)
RETURNS text[] LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path TO 'pg_catalog' AS $$
  SELECT array_remove(ARRAY[
      CASE WHEN t ~ 'mancuerna' THEN 'mancuernas' END,
      CASE WHEN t ~ '\mbarra\M' AND t !~ 'barra fija' THEN 'barra' END,
      CASE WHEN t ~ 'barra fija' THEN 'barra_fija' END,
      CASE WHEN t ~ 'paralelas' THEN 'paralelas' END,
      CASE WHEN t ~ 'maquina' AND t !~ 'maquina de remos' THEN 'maquina' END,
      CASE WHEN t ~ 'polea' THEN 'polea' END,
      CASE WHEN t ~ 'kettlebell|pesa rusa' THEN 'kettlebell' END,
      CASE WHEN t ~ '\mbanda' THEN 'banda' END,
      CASE WHEN t ~ 'peso corporal' THEN 'peso_corporal' END,
      CASE WHEN t ~ '\mbanco\M' THEN 'banco' END,
      CASE WHEN t ~ 'cajon' THEN 'cajon' END,
      CASE WHEN t ~ '\mdisco' THEN 'discos' END,
      CASE WHEN t ~ '\mcinta\M|bicicleta|\msoga\M|maquina de remos' THEN 'cardio' END,
      CASE WHEN t ~ 'pelota|rueda|landmine' THEN 'accesorios' END
    ], NULL)
  FROM (SELECT translate(lower(coalesce(p_text, '')),
        U&'\00E1\00E9\00ED\00F3\00FA\00C1\00C9\00CD\00D3\00DA', 'aeiouaeiou') AS t) x;
$$;

ALTER TABLE public.exercise_library
  ADD COLUMN IF NOT EXISTS equipment_tags text[]
  GENERATED ALWAYS AS (public.normalize_equipment(equipment)) STORED;
CREATE INDEX IF NOT EXISTS exercise_library_equipment_tags_idx
  ON public.exercise_library USING gin (equipment_tags);

COMMIT;

-- VERIFICACIÓN (9, 0 — todos los ejercicios globales con alguna etiqueta):
-- SELECT
--  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='session_templates'
--    AND column_name IN ('is_official','is_published','slug','goal','level','days_per_week','duration_minutes','default_weeks','equipment')) AS columnas,
--  (SELECT count(*) FROM public.exercise_library WHERE is_global AND equipment_tags = '{}') AS sin_etiqueta;

-- ROLLBACK: DROP POLICY de las 5 de arriba; las columnas nuevas son inofensivas.
