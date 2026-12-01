-- Verificación del seed de rutinas oficiales.
-- Correr DESPUÉS de supabase/seed_official_routines.sql, en el SQL Editor.
--
-- Esperado:
--   rutinas 18 · dias 61 · ejercicios 452 · publicadas 0
--   sin_ficha 0 · dosis_desfasada 0 · modo_mal 0
--   md5 = 83ae46ce64c42f6454de85a126a205f4
--
-- El md5 cubre slug, día, orden, nombre, series, texto de reps, descanso,
-- bloque y nota de los 452 ejercicios. Si coincide, cargó todo bien.
-- Si no coincide pero los conteos dan, revisar antes de publicar.

WITH filas AS (
  SELECT t.slug, rd.day_number, te.sort_order,
         t.slug || '|' || rd.day_number || '|' || te.sort_order || '|' || te.name || '|' ||
         te.sets || '|' || te.reps || '|' || te.rest_seconds || '|' ||
         coalesce(te.superset_group, '') || '|' || coalesce(te.technical_note, '') AS linea
    FROM public.template_exercises te
    JOIN public.session_templates t ON t.id = te.template_id AND t.is_official
    JOIN public.routine_days rd ON rd.id = te.routine_day_id
)
SELECT
  (SELECT count(*) FROM public.session_templates WHERE is_official) AS rutinas,
  (SELECT count(*) FROM public.routine_days rd
     JOIN public.session_templates t ON t.id = rd.template_id AND t.is_official) AS dias,
  (SELECT count(*) FROM filas) AS ejercicios,
  (SELECT count(*) FROM public.session_templates WHERE is_official AND is_published) AS publicadas,
  (SELECT count(*) FROM public.template_exercises te
     JOIN public.session_templates t ON t.id = te.template_id AND t.is_official
    WHERE te.library_exercise_id IS NULL) AS sin_ficha,
  (SELECT count(*) FROM public.template_exercises te
     JOIN public.session_templates t ON t.id = te.template_id AND t.is_official
    WHERE cardinality(coalesce(te.target_reps, te.target_seconds)) <> te.sets) AS dosis_desfasada,
  (SELECT count(*) FROM public.template_exercises te
     JOIN public.session_templates t ON t.id = te.template_id AND t.is_official
    WHERE (te.measure_type = 'time') <> (te.target_reps IS NULL)) AS modo_mal,
  md5(string_agg(linea, chr(10) ORDER BY slug, day_number, sort_order)) AS md5
FROM filas;

-- Detalle por rutina, para mirar a ojo:
-- SELECT t.slug, t.goal, t.level, t.days_per_week,
--        (SELECT count(*) FROM public.routine_days rd WHERE rd.template_id = t.id) AS dias,
--        (SELECT count(*) FROM public.template_exercises te WHERE te.template_id = t.id) AS ejercicios
--   FROM public.session_templates t WHERE t.is_official ORDER BY t.goal, t.level;
