-- migration_v35: structured target/actual reps per set
--
-- Reps used to be free text ("15-12-10-8") with no structured relationship to
-- the number of sets — nothing but display ever read it, and the student's
-- logging screen never asked for or stored real reps per set.
--
-- Adds nullable, additive columns only — nothing is dropped or renamed, so
-- every existing consumer of `reps` (text) / `completed_sets` / `weight_kg`
-- (PDF export, RoutineLibrary, the trainer's manual-session flows, the 1RM/
-- volume calculations in history & progress pages) keeps working unchanged.
--
-- No backfill: existing routines/logs get NULL target_reps/actual_reps.
-- The app falls back to parsing the legacy `reps` text where needed. The
-- trainer reconciles old routines the next time they edit them in the
-- routine builder (which now requires target_reps.length === sets to save).
--
-- No RLS changes: these are new columns on tables that already have
-- row-level (not column-level) RLS policies, so existing policies already
-- cover them. Verified with a 2-user test after applying, not assumed.

ALTER TABLE public.template_exercises
  ADD COLUMN IF NOT EXISTS target_reps integer[];

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS target_reps integer[];

ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS target_reps integer[];

ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS actual_reps integer[];
