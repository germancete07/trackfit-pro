-- migration_v37: time-based (isometric) mode per exercise
--
-- Phase 2 of the reps-per-serie work (migration_v35/v36). Isometric exercises
-- (planks, dead hangs, wall-sits) are measured in seconds held, not reps.
-- Real production data already shows a trainer hacking around this with the
-- free-text reps field (Nicolás Gelmi's routine has an exercise literally
-- stored as reps = '20"-25"').
--
-- Adds nullable/defaulted, additive columns only — nothing dropped or
-- renamed. `measure_type` defaults to 'reps' so every existing row (all of
-- them, today) keeps behaving exactly as before. No backfill: existing rows
-- get target_seconds/actual_seconds = NULL, consistent with how target_reps
-- was NOT backfilled in migration_v35.
--
-- Deliberately separate columns (target_seconds/actual_seconds) rather than
-- reinterpreting target_reps/actual_reps for time values — see
-- specs/isometric-time-mode.md for the rationale: code outside this task's
-- scope (1RM estimators in history/progress pages, PDF export, manual-session
-- flows) must never have to check measure_type before reading target_reps —
-- it simply never touches the new columns.
--
-- No RLS changes: additive columns on tables whose row-level policies
-- (including the exercise_id/session_id cross-check added in migration_v36)
-- already cover them. Verified with a 2-user test after applying, not assumed.

ALTER TABLE public.template_exercises
  ADD COLUMN IF NOT EXISTS measure_type text NOT NULL DEFAULT 'reps'
    CHECK (measure_type IN ('reps', 'time'));

ALTER TABLE public.template_exercises
  ADD COLUMN IF NOT EXISTS target_seconds integer[];

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS measure_type text NOT NULL DEFAULT 'reps'
    CHECK (measure_type IN ('reps', 'time'));

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS target_seconds integer[];

ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS measure_type text NOT NULL DEFAULT 'reps'
    CHECK (measure_type IN ('reps', 'time'));

ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS target_seconds integer[];

ALTER TABLE public.exercise_logs
  ADD COLUMN IF NOT EXISTS actual_seconds integer[];
