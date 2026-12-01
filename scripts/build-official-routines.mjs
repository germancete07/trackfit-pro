// Valida scripts/official-routines.mjs y genera supabase/seed_official_routines.sql
import fs from "node:fs";
import { ROUTINES } from "./official-routines.mjs";

const TIME_ONLY = /^(Plancha|Hollow|Bicicleta|Caminata|Remo en máquina \(cardio\)|Elíptico|Sombra|Marcha|Soga|Empuje de trineo|Desplazamiento|Estiramiento|Saltar)/;
const IMPACT = /Burpee|[Ss]alto|jump|Saltar|pogos|swing/;
const GRIP = /^(Remo con barra|Remo con mancuerna|Remo Pendlay|Remo en T|Remo invertido|Dominadas pronadas|Chin-ups|Caminata del granjero|Kettlebell swing)/;
const errs = [];

function parse(dose) {
  const m = dose.match(/^(\d+)(s?)x(\d+)$/);
  if (m) return { time: m[2] === "s", v: Array(+m[3]).fill(+m[1]) };
  if (!/^\d+(-\d+)+$/.test(dose)) throw new Error("dosis inválida: " + dose);
  return { time: false, v: dose.split("-").map(Number) };
}

const slugs = new Set(), rows = [], days = [];
for (const r of ROUTINES) {
  if (slugs.has(r.slug)) errs.push(`slug repetido ${r.slug}`);
  slugs.add(r.slug);
  r.days.forEach((day, i) => {
    const at = `${r.slug} / ${day.name}`;
    const names = day.blocks.flatMap(x => x.ex.map(e => e[0]));
    if (names.length < 6 || names.length > 8) errs.push(`${at}: ${names.length} ejercicios`);
    if (new Set(names).size !== names.length) errs.push(`${at}: ejercicio repetido`);
    if (names.some(n => n.startsWith("Peso muerto")) && names.filter(n => GRIP.test(n)).length > 1) errs.push(`${at}: demasiado agarre`);
    if (["descenso_peso", "salud"].includes(r.goal) && r.level === "beginner")
      names.filter(n => IMPACT.test(n)).forEach(n => errs.push(`${at}: impacto ${n}`));
    if (r.goal === "fuerza" && day.blocks[0].ex.length !== 1) errs.push(`${at}: el básico va solo`);
    days.push([r.slug, i + 1, day.name]);
    let order = 0, letter = 0;
    for (const bl of day.blocks) {
      if (bl.ex.length > 3) errs.push(`${at}: bloque de ${bl.ex.length}`);
      const g = bl.ex.length > 1 ? "ABCDEF"[letter++] : null;
      if (new Set(bl.ex.map(e => parse(e[1]).v.length)).size > 1) errs.push(`${at} ${g}: series distintas en el bloque`);
      for (const [name, dose, note] of bl.ex) {
        const p = parse(dose);
        if (p.time !== TIME_ONLY.test(name)) errs.push(`${at}: ${name} mal medido (${dose})`);
        const [lo, hi] = p.time ? [3, 300] : [1, 30];
        if (p.v.some(x => x < lo || x > hi)) errs.push(`${at}: ${name} fuera de rango`);
        rows.push([r.slug, i + 1, order++, name, p, bl.rest, g, note ?? null]);
      }
    }
  });
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }

const q = x => x === null ? "NULL::text" : `'${String(x).replace(/'/g, "''")}'`;
const arr = (a, t) => `ARRAY[${a.map(x => typeof x === "number" ? x : q(x)).join(",")}]::${t}[]`;
const TYPE = { hipertrofia: "Hipertrofia", fuerza: "Fuerza", resistencia: "Resistencia", recomposicion: "Funcional", descenso_peso: "Funcional", salud: "Adaptación", potencia: "Fuerza" };
const list = ROUTINES.map(r => q(r.slug)).join(", ");

const sql = `-- GENERADO por scripts/build-official-routines.mjs: no editar a mano.
-- Fuente: scripts/official-routines.mjs. Criterios: specs/rutinas-oficiales-criterios.md
-- Requiere migration_v47. Re-ejecutable: no es una migración.
-- Las rutinas nuevas entran SIN publicar; re-correrlo no cambia is_published.

BEGIN;

-- Oficiales viejas que ya no están en la fuente: sólo borradores que nadie usó.
DELETE FROM public.session_templates t
 WHERE t.is_official AND NOT t.is_published AND t.slug NOT IN (${list})
   AND NOT EXISTS (SELECT 1 FROM public.routine_assignments a WHERE a.template_id = t.id);

INSERT INTO public.session_templates
  (trainer_id, name, description, training_type, is_official, is_published, slug, goal, level, days_per_week, duration_minutes, default_weeks, equipment)
VALUES
${ROUTINES.map(r => `  (NULL, ${q(r.name)}, ${q(r.description)}, ${q(TYPE[r.goal])}, true, false, ${q(r.slug)}, ${q(r.goal)}, ${q(r.level)}, ${r.days.length}, ${r.minutes}, ${r.weeks}, ${arr(r.equipment, "text")})`).join(",\n")}
ON CONFLICT (slug) WHERE is_official DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, training_type = EXCLUDED.training_type,
  goal = EXCLUDED.goal, level = EXCLUDED.level, days_per_week = EXCLUDED.days_per_week,
  duration_minutes = EXCLUDED.duration_minutes, default_weeks = EXCLUDED.default_weeks, equipment = EXCLUDED.equipment;

-- Rehacer días y ejercicios es seguro con rutinas ya asignadas: las sesiones
-- del alumno copian los ejercicios en \`exercises\`, y \`sessions.routine_day_id\`
-- es ON DELETE SET NULL (v17), así que la sesión sobrevive y conserva
-- \`routine_day_name\`, que es lo que lee la app.
DELETE FROM public.template_exercises te USING public.session_templates t
 WHERE te.template_id = t.id AND t.is_official AND t.slug IN (${list});
DELETE FROM public.routine_days rd USING public.session_templates t
 WHERE rd.template_id = t.id AND t.is_official AND t.slug IN (${list});

INSERT INTO public.routine_days (template_id, day_number, name, sort_order)
SELECT t.id, d.n, d.name, d.n FROM (VALUES
${days.map(x => `  (${q(x[0])}, ${x[1]}, ${q(x[2])})`).join(",\n")}
) AS d(slug, n, name) JOIN public.session_templates t ON t.slug = d.slug AND t.is_official;

INSERT INTO public.template_exercises
  (template_id, routine_day_id, name, sets, reps, target_reps, measure_type, target_seconds, rest_seconds, sort_order, superset_group, technical_note, library_exercise_id)
SELECT t.id, rd.id, e.name, cardinality(e.dose),
  CASE WHEN e.mt = 'time' THEN array_to_string(e.dose, '″-') || '″' ELSE array_to_string(e.dose, '-') END,
  CASE WHEN e.mt = 'reps' THEN e.dose END, e.mt, CASE WHEN e.mt = 'time' THEN e.dose END,
  e.rest, e.ord, e.grp, e.note,
  (SELECT l.id FROM public.exercise_library l WHERE l.name = e.name AND l.is_global ORDER BY l.id LIMIT 1)
FROM (VALUES
${rows.map(x => `  (${q(x[0])}, ${x[1]}, ${x[2]}, ${q(x[3])}, '${x[4].time ? "time" : "reps"}', ${arr(x[4].v, "int")}, ${x[5]}, ${q(x[6])}, ${q(x[7])})`).join(",\n")}
) AS e(slug, n, ord, name, mt, dose, rest, grp, note)
JOIN public.session_templates t ON t.slug = e.slug AND t.is_official
JOIN public.routine_days rd ON rd.template_id = t.id AND rd.day_number = e.n;

DO $$
DECLARE v text;
BEGIN
  SELECT string_agg(DISTINCT te.name, ', ') INTO v FROM public.template_exercises te
    JOIN public.session_templates t ON t.id = te.template_id AND t.is_official AND t.slug IN (${list})
   WHERE te.library_exercise_id IS NULL;
  IF v IS NOT NULL THEN RAISE EXCEPTION 'Ejercicios inexistentes en exercise_library: %', v; END IF;
END $$;

COMMIT;
`;
fs.writeFileSync("supabase/seed_official_routines.sql", sql);
console.log(`${ROUTINES.length} rutinas, ${days.length} días, ${rows.length} ejercicios`);
