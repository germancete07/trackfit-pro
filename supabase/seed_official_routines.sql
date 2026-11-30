-- seed_official_routines.sql — rutinas oficiales de la biblioteca pública
--
-- >>> NO es una migración: se puede correr las veces que haga falta. <<<
-- Reemplaza días y ejercicios de cada rutina oficial por lo que dice este
-- archivo, así editar acá y volver a correr alcanza para actualizarlas.
--
-- Entran con `is_published = false`: no se ven hasta que alguien las revise y
-- las publique (panel de admin o un UPDATE a mano). La policy de lectura
-- (`templates_official_read`, v41) exige is_official AND is_published.
--
-- Los ejercicios se enganchan por nombre con `exercise_library` global, así el
-- alumno ve el video y la ficha. Si un nombre no existe, el script ABORTA: es
-- preferible eso a publicar una rutina con ejercicios huérfanos.
--
-- `sets` y el texto `reps` se derivan de target_reps, para que no puedan
-- quedar desfasados entre sí (el armador exige target_reps.length === sets).

BEGIN;

-- ── 1. Las rutinas ──────────────────────────────────────────────────────────

INSERT INTO public.session_templates
  (trainer_id, name, description, training_type, is_official, is_published,
   slug, goal, level, days_per_week, duration_minutes, default_weeks, equipment)
VALUES
  (NULL, 'Full body para empezar',
   'Tres días de cuerpo completo con máquinas y básicos simples. Pensada para los primeros meses: pocas series, técnica por encima del peso.',
   'Hipertrofia', true, false,
   'hipertrofia-full-body-3d-principiante', 'hipertrofia', 'beginner', 3, 50, 8,
   ARRAY['maquina','mancuernas','polea','barra','peso_corporal']),

  (NULL, 'Torso y pierna, cuatro días',
   'El clásico torso/pierna repetido dos veces por semana. El mejor punto de equilibrio entre frecuencia y recuperación cuando ya tenés base.',
   'Hipertrofia', true, false,
   'hipertrofia-torso-pierna-4d-intermedio', 'hipertrofia', 'intermediate', 4, 65, 10,
   ARRAY['barra','mancuernas','maquina','polea','banco']),

  (NULL, 'Empuje, tirón y pierna',
   'Cinco días separando empuje, tirón y pierna, con una segunda vuelta de torso. Volumen alto: pide buena recuperación y comer en serio.',
   'Hipertrofia', true, false,
   'hipertrofia-empuje-tiron-pierna-5d-avanzado', 'hipertrofia', 'advanced', 5, 70, 10,
   ARRAY['barra','mancuernas','maquina','polea','barra_fija','banco']),

  (NULL, 'Mancuernas en casa',
   'Tres días con un par de mancuernas y un banco. Sin máquinas ni poleas: sirve para entrenar en casa sin perder progreso.',
   'Hipertrofia', true, false,
   'hipertrofia-mancuernas-casa-3d', 'hipertrofia', 'beginner', 3, 45, 8,
   ARRAY['mancuernas','banco','peso_corporal']),

  (NULL, 'Fuerza en los básicos',
   'Tres días alrededor de sentadilla, press y peso muerto, en rangos de 5 a 8 repeticiones con descansos largos. Para aprender a levantar pesado.',
   'Fuerza', true, false,
   'fuerza-basicos-3d-principiante', 'fuerza', 'beginner', 3, 55, 12,
   ARRAY['barra','mancuernas','maquina','banco']),

  (NULL, 'Fuerza, cuatro días',
   'Cuatro días con un básico pesado por sesión y accesorios que sostienen ese levantamiento. Progresión por semana, no por sesión.',
   'Fuerza', true, false,
   'fuerza-torso-pierna-4d-intermedio', 'fuerza', 'intermediate', 4, 70, 12,
   ARRAY['barra','mancuernas','maquina','polea','barra_fija','banco']),

  (NULL, 'Recomposición',
   'Cuatro días de cuerpo completo mezclando trabajo de fuerza con series largas y poco descanso. Para bajar grasa sin resignar músculo.',
   'Hipertrofia', true, false,
   'recomposicion-full-body-4d-intermedio', 'recomposicion', 'intermediate', 4, 60, 10,
   ARRAY['barra','mancuernas','maquina','polea','kettlebell','peso_corporal']),

  (NULL, 'Circuitos y resistencia',
   'Tres días de circuitos con poco descanso y mucho peso corporal. El objetivo es aguantar, no levantar máximos.',
   'Resistencia', true, false,
   'resistencia-circuitos-3d-principiante', 'resistencia', 'beginner', 3, 40, 8,
   ARRAY['peso_corporal','mancuernas','kettlebell','cardio','banda'])
ON CONFLICT (slug) WHERE is_official DO UPDATE SET
  name             = EXCLUDED.name,
  description      = EXCLUDED.description,
  training_type    = EXCLUDED.training_type,
  goal             = EXCLUDED.goal,
  level            = EXCLUDED.level,
  days_per_week    = EXCLUDED.days_per_week,
  duration_minutes = EXCLUDED.duration_minutes,
  default_weeks    = EXCLUDED.default_weeks,
  equipment        = EXCLUDED.equipment;
-- `is_published` queda fuera del UPDATE a propósito: re-correr el seed no
-- despublica una rutina que ya estaba en la calle.

-- ── 2. Días y ejercicios, siempre desde cero ────────────────────────────────
-- Borrar y volver a insertar es seguro: las sesiones del alumno copian los
-- ejercicios al asignarse (tabla `exercises`), así que no dependen de estas filas.

DELETE FROM public.template_exercises te
 USING public.session_templates t
 WHERE te.template_id = t.id AND t.is_official;

DELETE FROM public.routine_days rd
 USING public.session_templates t
 WHERE rd.template_id = t.id AND t.is_official;

INSERT INTO public.routine_days (template_id, day_number, name, sort_order)
SELECT t.id, d.day_number, d.name, d.day_number
  FROM (VALUES
    ('hipertrofia-full-body-3d-principiante', 1, 'Día 1 — Full body A'),
    ('hipertrofia-full-body-3d-principiante', 2, 'Día 2 — Full body B'),
    ('hipertrofia-full-body-3d-principiante', 3, 'Día 3 — Full body C'),

    ('hipertrofia-torso-pierna-4d-intermedio', 1, 'Día 1 — Torso A'),
    ('hipertrofia-torso-pierna-4d-intermedio', 2, 'Día 2 — Pierna A'),
    ('hipertrofia-torso-pierna-4d-intermedio', 3, 'Día 3 — Torso B'),
    ('hipertrofia-torso-pierna-4d-intermedio', 4, 'Día 4 — Pierna B'),

    ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 'Día 1 — Empuje'),
    ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 'Día 2 — Tirón'),
    ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 'Día 3 — Pierna'),
    ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 'Día 4 — Empuje y hombro'),
    ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 'Día 5 — Tirón y brazo'),

    ('hipertrofia-mancuernas-casa-3d', 1, 'Día 1 — Tren superior'),
    ('hipertrofia-mancuernas-casa-3d', 2, 'Día 2 — Tren inferior'),
    ('hipertrofia-mancuernas-casa-3d', 3, 'Día 3 — Full body'),

    ('fuerza-basicos-3d-principiante', 1, 'Día 1 — Sentadilla'),
    ('fuerza-basicos-3d-principiante', 2, 'Día 2 — Press'),
    ('fuerza-basicos-3d-principiante', 3, 'Día 3 — Peso muerto'),

    ('fuerza-torso-pierna-4d-intermedio', 1, 'Día 1 — Sentadilla'),
    ('fuerza-torso-pierna-4d-intermedio', 2, 'Día 2 — Press banca'),
    ('fuerza-torso-pierna-4d-intermedio', 3, 'Día 3 — Peso muerto'),
    ('fuerza-torso-pierna-4d-intermedio', 4, 'Día 4 — Press militar'),

    ('recomposicion-full-body-4d-intermedio', 1, 'Día 1 — Full body A'),
    ('recomposicion-full-body-4d-intermedio', 2, 'Día 2 — Full body B'),
    ('recomposicion-full-body-4d-intermedio', 3, 'Día 3 — Full body C'),
    ('recomposicion-full-body-4d-intermedio', 4, 'Día 4 — Full body D'),

    ('resistencia-circuitos-3d-principiante', 1, 'Día 1 — Circuito A'),
    ('resistencia-circuitos-3d-principiante', 2, 'Día 2 — Circuito B'),
    ('resistencia-circuitos-3d-principiante', 3, 'Día 3 — Circuito C')
  ) AS d(slug, day_number, name)
  JOIN public.session_templates t ON t.slug = d.slug AND t.is_official;

INSERT INTO public.template_exercises
  (template_id, routine_day_id, name, sets, reps, target_reps, measure_type,
   rest_seconds, sort_order, library_exercise_id)
SELECT
  t.id,
  rd.id,
  e.ex_name,
  cardinality(e.target_reps),
  array_to_string(e.target_reps, '-'),
  e.target_reps,
  'reps',
  e.rest_seconds,
  e.sort_order,
  (SELECT l.id FROM public.exercise_library l
    WHERE l.name = e.ex_name AND l.is_global ORDER BY l.id LIMIT 1)
FROM (VALUES
  -- ── Full body para empezar ────────────────────────────────────────────────
  ('hipertrofia-full-body-3d-principiante', 1, 1, 'Prensa de piernas', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 1, 2, 'Press en máquina pecho', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 1, 3, 'Jalón al pecho en polea', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 1, 4, 'Curl femoral acostado en máquina', ARRAY[12,12,12], 75),
  ('hipertrofia-full-body-3d-principiante', 1, 5, 'Elevaciones laterales con mancuernas', ARRAY[15,15,15], 60),
  ('hipertrofia-full-body-3d-principiante', 1, 6, 'Crunch abdominal', ARRAY[15,15,15], 45),

  ('hipertrofia-full-body-3d-principiante', 2, 1, 'Sentadilla goblet con mancuerna', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 2, 2, 'Press banca con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 2, 3, 'Remo en polea sentado', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 2, 4, 'Extensión de cuádriceps en máquina', ARRAY[15,15,15], 60),
  ('hipertrofia-full-body-3d-principiante', 2, 5, 'Curl de bíceps con mancuernas alternado', ARRAY[12,12,12], 60),
  ('hipertrofia-full-body-3d-principiante', 2, 6, 'Pájaro perro', ARRAY[12,12,12], 45),

  ('hipertrofia-full-body-3d-principiante', 3, 1, 'Peso muerto rumano', ARRAY[10,10,10], 120),
  ('hipertrofia-full-body-3d-principiante', 3, 2, 'Press en máquina hombros', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 3, 3, 'Remo en máquina pecho apoyado', ARRAY[12,12,12], 90),
  ('hipertrofia-full-body-3d-principiante', 3, 4, 'Elevación de talones de pie', ARRAY[15,15,15], 45),
  ('hipertrofia-full-body-3d-principiante', 3, 5, 'Extensión de tríceps en polea', ARRAY[12,12,12], 60),
  ('hipertrofia-full-body-3d-principiante', 3, 6, 'Dead bug', ARRAY[12,12,12], 45),

  -- ── Torso y pierna, cuatro días ───────────────────────────────────────────
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 1, 'Press banca con barra', ARRAY[10,10,8,8], 150),
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 2, 'Remo con barra pronado', ARRAY[10,10,10], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 3, 'Press militar con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 4, 'Jalón agarre neutro en polea', ARRAY[12,12,12], 90),
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 5, 'Elevaciones laterales con mancuernas', ARRAY[15,15,15], 60),
  ('hipertrofia-torso-pierna-4d-intermedio', 1, 6, 'Curl de bíceps con barra', ARRAY[12,12,12], 60),

  ('hipertrofia-torso-pierna-4d-intermedio', 2, 1, 'Sentadilla con barra trasera', ARRAY[10,10,8,8], 180),
  ('hipertrofia-torso-pierna-4d-intermedio', 2, 2, 'Peso muerto rumano', ARRAY[10,10,10], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 2, 3, 'Prensa de piernas', ARRAY[12,12,12], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 2, 4, 'Curl femoral sentado en máquina', ARRAY[12,12,12], 75),
  ('hipertrofia-torso-pierna-4d-intermedio', 2, 5, 'Elevación de talones de pie', ARRAY[15,15,15], 45),
  ('hipertrofia-torso-pierna-4d-intermedio', 2, 6, 'Plancha lateral', ARRAY[12,12], 45),

  ('hipertrofia-torso-pierna-4d-intermedio', 3, 1, 'Press banca inclinado con mancuernas', ARRAY[10,10,10], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 3, 2, 'Remo en polea sentado', ARRAY[12,12,12], 90),
  ('hipertrofia-torso-pierna-4d-intermedio', 3, 3, 'Press militar con barra', ARRAY[10,10,8], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 3, 4, 'Pull-over en polea', ARRAY[12,12,12], 75),
  ('hipertrofia-torso-pierna-4d-intermedio', 3, 5, 'Face pull en polea', ARRAY[15,15,15], 60),
  ('hipertrofia-torso-pierna-4d-intermedio', 3, 6, 'Extensión de tríceps en polea', ARRAY[12,12,12], 60),

  ('hipertrofia-torso-pierna-4d-intermedio', 4, 1, 'Peso muerto convencional', ARRAY[8,8,6,6], 180),
  ('hipertrofia-torso-pierna-4d-intermedio', 4, 2, 'Sentadilla búlgara', ARRAY[12,12,12], 90),
  ('hipertrofia-torso-pierna-4d-intermedio', 4, 3, 'Hip thrust con barra', ARRAY[12,12,12], 120),
  ('hipertrofia-torso-pierna-4d-intermedio', 4, 4, 'Extensión de cuádriceps en máquina', ARRAY[15,15,15], 60),
  ('hipertrofia-torso-pierna-4d-intermedio', 4, 5, 'Elevación de talones sentado', ARRAY[15,15,15], 45),
  ('hipertrofia-torso-pierna-4d-intermedio', 4, 6, 'Rueda abdominal', ARRAY[10,10,10], 60),

  -- ── Empuje, tirón y pierna ────────────────────────────────────────────────
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 1, 'Press banca con barra', ARRAY[8,8,6,6], 180),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 2, 'Press banca inclinado con mancuernas', ARRAY[10,10,10], 120),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 3, 'Press en máquina hombros', ARRAY[12,12,12], 90),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 4, 'Cruce de poleas alto a bajo', ARRAY[15,15,15], 60),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 5, 'Press francés con barra EZ', ARRAY[12,12,12], 75),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 1, 6, 'Extensión de tríceps en polea', ARRAY[15,15,15], 60),

  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 1, 'Dominadas pronadas', ARRAY[8,8,6,6], 150),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 2, 'Remo Pendlay con barra', ARRAY[10,10,8], 150),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 3, 'Remo con mancuerna unilateral', ARRAY[12,12,12], 90),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 4, 'Pull-over en polea', ARRAY[15,15,15], 60),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 5, 'Curl martillo', ARRAY[12,12,12], 60),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 2, 6, 'Curl de bíceps en polea', ARRAY[15,15,15], 60),

  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 1, 'Sentadilla con barra trasera', ARRAY[8,8,6,6], 180),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 2, 'Peso muerto rumano', ARRAY[10,10,10], 150),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 3, 'Hack squat en máquina', ARRAY[12,12,12], 120),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 4, 'Curl femoral acostado en máquina', ARRAY[12,12,12], 75),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 5, 'Elevación de talones de pie', ARRAY[15,15,15,15], 45),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 3, 6, 'Elevación de piernas colgado', ARRAY[12,12,12], 60),

  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 1, 'Press militar con barra', ARRAY[8,8,6,6], 150),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 2, 'Press Arnold', ARRAY[12,12,12], 90),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 3, 'Elevaciones laterales con mancuernas', ARRAY[15,15,15,15], 45),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 4, 'Aperturas con mancuernas planas', ARRAY[12,12,12], 75),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 5, 'Fondos en paralelas', ARRAY[10,10,10], 90),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 4, 6, 'Vuelos laterales en polea baja', ARRAY[15,15,15], 45),

  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 1, 'Chin-ups (dominadas supinas)', ARRAY[8,8,8], 150),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 2, 'Remo en T con barra', ARRAY[10,10,10], 120),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 3, 'Jalón agarre estrecho', ARRAY[12,12,12], 90),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 4, 'Elevaciones posteriores (pájaros)', ARRAY[15,15,15], 45),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 5, 'Curl concentrado', ARRAY[12,12,12], 60),
  ('hipertrofia-empuje-tiron-pierna-5d-avanzado', 5, 6, 'Extensión de tríceps sobre cabeza', ARRAY[12,12,12], 60),

  -- ── Mancuernas en casa ────────────────────────────────────────────────────
  ('hipertrofia-mancuernas-casa-3d', 1, 1, 'Press banca con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 1, 2, 'Remo con mancuerna unilateral', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 1, 3, 'Press militar con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 1, 4, 'Elevaciones laterales con mancuernas', ARRAY[15,15,15], 60),
  ('hipertrofia-mancuernas-casa-3d', 1, 5, 'Curl martillo', ARRAY[12,12,12], 60),
  ('hipertrofia-mancuernas-casa-3d', 1, 6, 'Fondos en banco para tríceps', ARRAY[12,12,12], 60),

  ('hipertrofia-mancuernas-casa-3d', 2, 1, 'Sentadilla goblet con mancuerna', ARRAY[15,15,15], 90),
  ('hipertrofia-mancuernas-casa-3d', 2, 2, 'Sentadilla búlgara', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 2, 3, 'Peso muerto a una pierna', ARRAY[10,10,10], 75),
  ('hipertrofia-mancuernas-casa-3d', 2, 4, 'Step-up con mancuernas', ARRAY[12,12,12], 75),
  ('hipertrofia-mancuernas-casa-3d', 2, 5, 'Puente de glúteos en suelo', ARRAY[15,15,15], 60),
  ('hipertrofia-mancuernas-casa-3d', 2, 6, 'Elevación de talones unilateral', ARRAY[15,15,15], 45),

  ('hipertrofia-mancuernas-casa-3d', 3, 1, 'Zancadas con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 3, 2, 'Press banca inclinado con mancuernas', ARRAY[12,12,12], 90),
  ('hipertrofia-mancuernas-casa-3d', 3, 3, 'Pull-over con mancuerna', ARRAY[12,12,12], 75),
  ('hipertrofia-mancuernas-casa-3d', 3, 4, 'Curl de bíceps con mancuernas alternado', ARRAY[12,12,12], 60),
  ('hipertrofia-mancuernas-casa-3d', 3, 5, 'Patada de tríceps con mancuerna', ARRAY[15,15,15], 45),
  ('hipertrofia-mancuernas-casa-3d', 3, 6, 'Plancha isométrica', ARRAY[12,12,12], 45),

  -- ── Fuerza en los básicos ─────────────────────────────────────────────────
  ('fuerza-basicos-3d-principiante', 1, 1, 'Sentadilla con barra trasera', ARRAY[8,8,8,8], 180),
  ('fuerza-basicos-3d-principiante', 1, 2, 'Press banca con barra', ARRAY[8,8,8], 150),
  ('fuerza-basicos-3d-principiante', 1, 3, 'Remo con barra pronado', ARRAY[10,10,10], 120),
  ('fuerza-basicos-3d-principiante', 1, 4, 'Plancha isométrica', ARRAY[12,12,12], 60),

  ('fuerza-basicos-3d-principiante', 2, 1, 'Press militar con barra', ARRAY[8,8,8,8], 180),
  ('fuerza-basicos-3d-principiante', 2, 2, 'Prensa de piernas', ARRAY[10,10,10], 120),
  ('fuerza-basicos-3d-principiante', 2, 3, 'Dominadas asistidas en máquina', ARRAY[8,8,8], 120),
  ('fuerza-basicos-3d-principiante', 2, 4, 'Curl de bíceps con barra', ARRAY[10,10,10], 75),

  ('fuerza-basicos-3d-principiante', 3, 1, 'Peso muerto convencional', ARRAY[6,6,5,5], 210),
  ('fuerza-basicos-3d-principiante', 3, 2, 'Press banca con mancuernas', ARRAY[10,10,10], 120),
  ('fuerza-basicos-3d-principiante', 3, 3, 'Remo en polea sentado', ARRAY[12,12,12], 90),
  ('fuerza-basicos-3d-principiante', 3, 4, 'Elevación de talones de pie', ARRAY[15,15,15], 45),

  -- ── Fuerza, cuatro días ───────────────────────────────────────────────────
  ('fuerza-torso-pierna-4d-intermedio', 1, 1, 'Sentadilla con barra trasera', ARRAY[6,6,5,5,5], 210),
  ('fuerza-torso-pierna-4d-intermedio', 1, 2, 'Sentadilla frontal con barra', ARRAY[8,8,8], 150),
  ('fuerza-torso-pierna-4d-intermedio', 1, 3, 'Curl femoral acostado en máquina', ARRAY[12,12,12], 75),
  ('fuerza-torso-pierna-4d-intermedio', 1, 4, 'Pallof press', ARRAY[12,12,12], 60),

  ('fuerza-torso-pierna-4d-intermedio', 2, 1, 'Press banca con barra', ARRAY[6,6,5,5,5], 210),
  ('fuerza-torso-pierna-4d-intermedio', 2, 2, 'Press banca inclinado con barra', ARRAY[8,8,8], 150),
  ('fuerza-torso-pierna-4d-intermedio', 2, 3, 'Remo con barra pronado', ARRAY[8,8,8], 150),
  ('fuerza-torso-pierna-4d-intermedio', 2, 4, 'Press francés con barra', ARRAY[12,12,12], 75),

  ('fuerza-torso-pierna-4d-intermedio', 3, 1, 'Peso muerto convencional', ARRAY[5,5,5,3,3], 240),
  ('fuerza-torso-pierna-4d-intermedio', 3, 2, 'Good morning con barra', ARRAY[10,10,10], 120),
  ('fuerza-torso-pierna-4d-intermedio', 3, 3, 'Dominadas pronadas', ARRAY[8,8,8], 120),
  ('fuerza-torso-pierna-4d-intermedio', 3, 4, 'Elevación de piernas colgado', ARRAY[12,12,12], 60),

  ('fuerza-torso-pierna-4d-intermedio', 4, 1, 'Press militar con barra', ARRAY[6,6,5,5,5], 210),
  ('fuerza-torso-pierna-4d-intermedio', 4, 2, 'Push press con barra', ARRAY[6,6,6], 150),
  ('fuerza-torso-pierna-4d-intermedio', 4, 3, 'Remo en polea sentado', ARRAY[12,12,12], 90),
  ('fuerza-torso-pierna-4d-intermedio', 4, 4, 'Face pull en polea', ARRAY[15,15,15], 60),

  -- ── Recomposición ─────────────────────────────────────────────────────────
  ('recomposicion-full-body-4d-intermedio', 1, 1, 'Sentadilla con barra trasera', ARRAY[8,8,8], 120),
  ('recomposicion-full-body-4d-intermedio', 1, 2, 'Press banca con mancuernas', ARRAY[12,12,12], 75),
  ('recomposicion-full-body-4d-intermedio', 1, 3, 'Remo en polea sentado', ARRAY[15,15,15], 60),
  ('recomposicion-full-body-4d-intermedio', 1, 4, 'Kettlebell swing', ARRAY[20,20,20], 45),
  ('recomposicion-full-body-4d-intermedio', 1, 5, 'Plancha isométrica', ARRAY[12,12,12], 45),

  ('recomposicion-full-body-4d-intermedio', 2, 1, 'Peso muerto rumano', ARRAY[10,10,10], 120),
  ('recomposicion-full-body-4d-intermedio', 2, 2, 'Press militar con mancuernas', ARRAY[12,12,12], 75),
  ('recomposicion-full-body-4d-intermedio', 2, 3, 'Jalón al pecho en polea', ARRAY[15,15,15], 60),
  ('recomposicion-full-body-4d-intermedio', 2, 4, 'Zancada inversa', ARRAY[15,15,15], 60),
  ('recomposicion-full-body-4d-intermedio', 2, 5, 'Escalador (mountain climber)', ARRAY[20,20,20], 45),

  ('recomposicion-full-body-4d-intermedio', 3, 1, 'Prensa de piernas', ARRAY[15,15,15], 90),
  ('recomposicion-full-body-4d-intermedio', 3, 2, 'Press banca inclinado con mancuernas', ARRAY[12,12,12], 75),
  ('recomposicion-full-body-4d-intermedio', 3, 3, 'Remo con mancuerna unilateral', ARRAY[12,12,12], 60),
  ('recomposicion-full-body-4d-intermedio', 3, 4, 'Hip thrust con barra', ARRAY[15,15,15], 75),
  ('recomposicion-full-body-4d-intermedio', 3, 5, 'Russian twist', ARRAY[20,20,20], 45),

  ('recomposicion-full-body-4d-intermedio', 4, 1, 'Sentadilla goblet con mancuerna', ARRAY[15,15,15], 75),
  ('recomposicion-full-body-4d-intermedio', 4, 2, 'Fondos en paralelas', ARRAY[10,10,10], 90),
  ('recomposicion-full-body-4d-intermedio', 4, 3, 'Remo en máquina pecho apoyado', ARRAY[15,15,15], 60),
  ('recomposicion-full-body-4d-intermedio', 4, 4, 'Curl femoral sentado en máquina', ARRAY[15,15,15], 60),
  ('recomposicion-full-body-4d-intermedio', 4, 5, 'Burpee', ARRAY[12,12,12], 60),

  -- ── Circuitos y resistencia ───────────────────────────────────────────────
  ('resistencia-circuitos-3d-principiante', 1, 1, 'Sentadilla goblet con mancuerna', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 1, 2, 'Press banca con mancuernas', ARRAY[15,15,15], 30),
  ('resistencia-circuitos-3d-principiante', 1, 3, 'Remo con mancuerna unilateral', ARRAY[15,15,15], 30),
  ('resistencia-circuitos-3d-principiante', 1, 4, 'Escalador (mountain climber)', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 1, 5, 'Saltar la cuerda', ARRAY[30,30,30], 60),

  ('resistencia-circuitos-3d-principiante', 2, 1, 'Kettlebell swing', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 2, 2, 'Zancadas con mancuernas', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 2, 3, 'Press militar con mancuernas', ARRAY[15,15,15], 30),
  ('resistencia-circuitos-3d-principiante', 2, 4, 'Plancha isométrica', ARRAY[15,15,15], 30),
  ('resistencia-circuitos-3d-principiante', 2, 5, 'Bicicleta estática', ARRAY[20,20], 60),

  ('resistencia-circuitos-3d-principiante', 3, 1, 'Burpee', ARRAY[12,12,12], 30),
  ('resistencia-circuitos-3d-principiante', 3, 2, 'Puente de glúteos en suelo', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 3, 3, 'Remo invertido en barra', ARRAY[12,12,12], 30),
  ('resistencia-circuitos-3d-principiante', 3, 4, 'Clamshell con banda', ARRAY[20,20,20], 30),
  ('resistencia-circuitos-3d-principiante', 3, 5, 'Caminata inclinada en cinta', ARRAY[20,20], 60)
) AS e(slug, day_number, sort_order, ex_name, target_reps, rest_seconds)
JOIN public.session_templates t ON t.slug = e.slug AND t.is_official
JOIN public.routine_days rd ON rd.template_id = t.id AND rd.day_number = e.day_number;

-- ── 3. Red de seguridad ─────────────────────────────────────────────────────
-- Un nombre mal escrito dejaría library_exercise_id en NULL y la rutina saldría
-- sin video ni ficha. Mejor abortar que publicar algo a medias.

DO $$
DECLARE v_huerfanos text;
BEGIN
  SELECT string_agg(DISTINCT te.name, ', ')
    INTO v_huerfanos
    FROM public.template_exercises te
    JOIN public.session_templates t ON t.id = te.template_id AND t.is_official
   WHERE te.library_exercise_id IS NULL;

  IF v_huerfanos IS NOT NULL THEN
    RAISE EXCEPTION 'Estos ejercicios no existen en exercise_library: %', v_huerfanos;
  END IF;
END $$;

-- Toda rutina oficial tiene que tener tantos días como dice days_per_week.
DO $$
DECLARE v_mal text;
BEGIN
  -- El string_agg va AFUERA del GROUP BY: adentro agregaría por grupo y
  -- SELECT INTO se quedaría con el primero, tapando los demás.
  SELECT string_agg(x.txt, '; ') INTO v_mal FROM (
    SELECT t.slug || ' (' || t.days_per_week || ' declarados, ' || count(rd.id) || ' cargados)' AS txt
      FROM public.session_templates t
      LEFT JOIN public.routine_days rd ON rd.template_id = t.id
     WHERE t.is_official
     GROUP BY t.id, t.slug, t.days_per_week
    HAVING count(rd.id) <> t.days_per_week
  ) x;

  IF v_mal IS NOT NULL THEN
    RAISE EXCEPTION 'Rutinas con días incompletos: %', v_mal;
  END IF;
END $$;

COMMIT;

-- VERIFICACIÓN — subconsultas, NO joins: unir routine_days y template_exercises
-- en la misma query multiplica el conteo de ejercicios por la cantidad de días.
-- SELECT t.slug, t.days_per_week AS declara,
--        (SELECT count(*) FROM public.routine_days rd WHERE rd.template_id = t.id) AS dias,
--        (SELECT count(*) FROM public.template_exercises te WHERE te.template_id = t.id) AS ejercicios,
--        (SELECT count(*) FROM public.template_exercises te WHERE te.template_id = t.id
--           AND te.library_exercise_id IS NULL) AS sin_ficha,
--        t.is_published
--   FROM public.session_templates t
--  WHERE t.is_official ORDER BY t.goal, t.level;

-- PUBLICAR (después de revisarlas):
-- UPDATE public.session_templates SET is_published = true WHERE is_official;
