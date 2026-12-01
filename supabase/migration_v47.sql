-- migration_v47: objetivos nuevos y ejercicios que faltaban en la biblioteca global
--
-- >>> SE PUEDE APLICAR YA (después de v46) y ANTES de seed_official_routines.sql <<<
--
-- Los CHECK sólo se amplían: ninguna fila existente deja de ser válida.
-- Ojo: los valores están replicados en TrainingGoal (lib/types.ts).
-- Idempotente.

BEGIN;

ALTER TABLE public.session_templates DROP CONSTRAINT IF EXISTS session_templates_goal_check;
ALTER TABLE public.session_templates ADD CONSTRAINT session_templates_goal_check CHECK (
  goal IS NULL OR goal IN ('hipertrofia','fuerza','recomposicion','resistencia','descenso_peso','salud','potencia'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_fitness_goal_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_fitness_goal_check CHECK (
  fitness_goal IS NULL OR fitness_goal IN ('hipertrofia','fuerza','recomposicion','resistencia','descenso_peso','salud','potencia'));

-- `equipment` usa palabras que normalize_equipment (v41) reconoce.
INSERT INTO public.exercise_library
  (trainer_id, is_global, name, muscle_group, muscle_primary, muscle_secondary, category, subcategory, pattern, equipment, level, description)
SELECT NULL, true, v.name, v.mg, v.mp, v.ms, v.cat, v.sub, v.pat, v.eq, v.lvl, v.des
FROM (VALUES
 ('Flexiones de brazos','pecho','Pecho','Tríceps','sup','empuje-h','empuje-h','Peso corporal',1,'Cuerpo en línea, codos a 45 grados. Manos elevadas para hacerla más fácil.'),
 ('Peso muerto rumano con mancuernas','piernas','Isquiotibiales','Glúteos','inf','cadera','cadera','Mancuernas',1,'Cadera atrás, espalda neutra, mancuernas pegadas a las piernas.'),
 ('Sentadilla a banco','piernas','Cuádriceps','Glúteos','inf','rodilla','rodilla','Banco',1,'Sentarse con control y pararse sin impulso.'),
 ('Abducción de cadera en máquina','gluteos','Glúteos',NULL,'inf','cadera','cadera','Máquina',1,'Abrir con control, sin despegar la espalda del respaldo.'),
 ('Remo con banda','espalda','Dorsal','Bíceps','sup','tiron-h','tiron-h','Banda elástica',1,'Llevar los codos atrás y juntar escápulas.'),
 ('Press de pecho con banda','pecho','Pecho','Tríceps','sup','empuje-h','empuje-h','Banda elástica',1,'Banda por detrás de la espalda, empujar al frente sin elevar hombros.'),
 ('Desplazamiento lateral con banda','gluteos','Glúteos',NULL,'func','cadera','funcional','Banda elástica',1,'Pasos laterales cortos, banda tensa y rodillas alineadas.'),
 ('Caminata del granjero','core','Core','Antebrazo','func','carga','funcional','Mancuernas o kettlebell',1,'Caminar erguido con peso en ambas manos, pasos cortos.'),
 ('Elíptico','cardio','Cardio',NULL,'func','cardio','funcional','Bicicleta elíptica',1,'Cardio sin impacto a ritmo sostenido.'),
 ('Marcha en el lugar con rodillas altas','cardio','Cardio',NULL,'func','cardio','funcional','Peso corporal',1,'Marchar sin saltar, siempre con un pie apoyado.'),
 ('Sombra de boxeo','cardio','Cardio',NULL,'func','cardio','funcional','Peso corporal',1,'Golpes al aire con pies apoyados, sin saltar.'),
 ('Soga de batida','cardio','Cardio','Hombros','func','cardio','funcional','Soga de batida',2,'Ondas continuas con rodillas semiflexionadas.'),
 ('Empuje de trineo','piernas','Cuádriceps','Glúteos','func','cardio','funcional','Trineo con discos',2,'Empujar con brazos firmes y pasos cortos.'),
 ('Salto con contramovimiento','piernas','Cuádriceps','Glúteos','pot','saltos','potencia','Peso corporal',2,'Bajar rápido y saltar lo más alto posible. Aterrizar suave.'),
 ('Saltos de tobillo (pogos)','piernas','Gastrocnemio',NULL,'pot','saltos','potencia','Peso corporal',2,'Rebotes cortos con rodillas casi extendidas.')
) AS v(name,mg,mp,ms,cat,sub,pat,eq,lvl,des)
WHERE NOT EXISTS (SELECT 1 FROM public.exercise_library l WHERE l.is_global AND l.name = v.name);

COMMIT;

-- VERIFICACIÓN (debe dar 0): SELECT count(*) FROM exercise_library WHERE is_global AND cardinality(equipment_tags)=0;
-- ROLLBACK: los valores nuevos son inofensivos; volver a los CHECK de v41/v42 exige que ninguna fila los use.
