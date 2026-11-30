// Pruebas de la lógica pura (métricas, registro de series, fechas). Uso: npm run test:logic
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import ts from "typescript";

const out = fs.mkdtempSync(path.join(os.tmpdir(), "tf-logic-"));
fs.writeFileSync(path.join(out, "package.json"), '{"type":"module"}');
const load = async () => {
  const mods = ["dates", "repsParsing", "metrics", "trainingLog", "progressData", "safeNextPath"];
  for (const m of mods) {
    const js = ts.transpileModule(fs.readFileSync(`lib/${m}.ts`, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText.replace(/"@\/lib\/(\w+)"/g, '"./$1.js"');
    fs.writeFileSync(path.join(out, `${m}.js`), js);
  }
  return Object.assign({}, ...(await Promise.all(mods.map(m => import(pathToFileURL(path.join(out, `${m}.js`)).href)))));
};
const L = await load();

let passed = 0;
const failed = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed.push(name); console.log(`FALLA: ${name}\n  ${e.message.split("\n").slice(0, 6).join("\n  ")}`); }
}
const log = (o = {}) => ({
  session_id: "s1", logged_at: "2026-11-25T15:00:00Z", weight_kg: null, completed_sets: 0, measure_type: "reps",
  actual_reps: null, actual_seconds: null, actual_weights: null, rpe: null,
  exercise: { name: "Press", reps: "8-8-8", muscle_group: "Pecho" }, ...o,
});
const ex = (o = {}) => ({
  id: "e1", name: "Press", sets: 3, reps: "8-8-8", target_reps: [8, 8, 8], target_seconds: null, measure_type: "reps",
  exercise_logs: [], ...o,
});
const S = (weight, amount, checked = true) => ({ weight, amount, checked });

// Fechas
test("22 h de Argentina sigue siendo hoy", () => assert.equal(L.dateStrAR(new Date("2026-11-30T01:00:00Z")), "2026-11-29"));
test("lunes de un domingo", () => assert.equal(L.mondayOf("2026-11-29"), "2026-11-23"));
test("lastWeeks termina en la semana actual", () => assert.deepEqual(L.lastWeeks("2026-11-29", 2), ["2026-11-16", "2026-11-23"]));

// Series y volumen
test("peso por serie", () => assert.equal(L.setsVolume(L.performedSets(log({ actual_reps: [8, 8, 6], actual_weights: [80, 85, 90], weight_kg: 90, completed_sets: 3 }))), 80 * 8 + 85 * 8 + 90 * 6));
test("serie del medio sin tildar no cuenta", () => assert.equal(L.performedSets(log({ actual_reps: [8, null, 6], actual_weights: [80, null, 90] })).length, 2));
test("log sin peso por serie usa el máximo", () => assert.equal(L.setsVolume(L.performedSets(log({ actual_reps: [10, 10], weight_kg: 50, completed_sets: 2 }))), 1000));
test("log viejo usa reps objetivo", () => assert.equal(L.setsVolume(L.performedSets(log({ weight_kg: 50, completed_sets: 3 }))), 1200));
test("log viejo con una sola rep objetivo", () => assert.equal(L.setsVolume(L.performedSets(log({ weight_kg: 10, completed_sets: 3, exercise: { name: "x", reps: "12", muscle_group: null } }))), 360));
test("peso corporal no suma volumen", () => assert.equal(L.setsVolume(L.performedSets(log({ actual_reps: [12, 12], actual_weights: [null, null] }))), 0));
test("actual_weights manda sobre weight_kg", () => assert.equal(L.performedSets(log({ actual_reps: [5], actual_weights: [null], weight_kg: 99 }))[0].weight, null));
test("tiempo no suma volumen", () => assert.equal(L.setsVolume(L.performedSets(log({ measure_type: "time", actual_seconds: [45], actual_weights: [10] }))), 0));
test("sin series", () => assert.equal(L.performedSets(log()).length, 0));

// Récords
const best = (...sets) => L.bestMark(sets);
const w = (weight, reps) => ({ weight, reps, seconds: null });
const t = seconds => ({ weight: null, reps: null, seconds });
test("récord de peso", () => assert.ok(L.isRecord(best(w(82.5, 5)), best(w(80, 8)))));
test("igualar no es récord", () => assert.ok(!L.isRecord(best(w(80, 5)), best(w(80, 8)))));
test("primera vez no es récord", () => assert.ok(!L.isRecord(best(w(80, 5)), null)));
test("récord de reps con peso corporal", () => assert.ok(L.isRecord(best(w(null, 13)), best(w(null, 12)))));
test("récord de tiempo", () => assert.ok(L.isRecord(best(t(61)), best(t(60)))));
test("peso y reps no se comparan", () => assert.ok(!L.isRecord(best(w(20, 5)), best(w(null, 12)))));
test("1RM", () => { assert.equal(L.estimateOneRepMax(100, 1), 100); assert.equal(L.estimateOneRepMax(100, 10), 133.3); assert.equal(L.estimateOneRepMax(100, 13), null); });
test("personalRecords marca la mejora", () => {
  const r = L.personalRecords([
    log({ logged_at: "2026-11-01T15:00:00Z", actual_reps: [5], actual_weights: [80] }),
    log({ logged_at: "2026-11-08T15:00:00Z", actual_reps: [5], actual_weights: [85] }),
    log({ logged_at: "2026-11-15T15:00:00Z", actual_reps: [5], actual_weights: [82], exercise: { name: " press ", reps: "5", muscle_group: null } }),
  ]);
  assert.equal(r.length, 1); assert.equal(r[0].value, 85); assert.equal(r[0].date, "2026-11-08"); assert.ok(r[0].improved);
});

// Semanas
test("volumen semanal incluye semanas vacías y corte 21 h", () => {
  const weeks = L.lastWeeks("2026-11-29", 3);
  const v = L.weeklyVolume([log({ logged_at: "2026-11-30T01:00:00Z", actual_reps: [10], actual_weights: [10] })], weeks);
  assert.deepEqual(v.map(p => p.value), [0, 0, 100]);
});
test("racha: la semana en curso vacía no corta", () => assert.equal(L.weekStreak([0, 1, 2, 0].map(value => ({ week: "", value }))), 2));
test("racha: hueco corta", () => assert.equal(L.weekStreak([1, 0, 2, 1].map(value => ({ week: "", value }))), 2));
test("buildProgress vacío", () => { const p = L.buildProgress([], [], "2026-11-29"); assert.equal(p.volume.length, 8); assert.equal(p.streakWeeks, 0); });
test("buildProgress es serializable", () => { const p = L.buildProgress([log({ actual_reps: [8], actual_weights: [80], rpe: 8 })], ["2026-11-25"], "2026-11-29"); assert.deepEqual(JSON.parse(JSON.stringify(p)), p); assert.equal(p.streakWeeks, 1); assert.equal(p.trends[0].points[0].value, 80); });

// Peso
test("parseWeight", () => {
  assert.equal(L.parseWeight("82,5"), 82.5); assert.equal(L.parseWeight(" 82.5 "), 82.5); assert.equal(L.parseWeight(""), null);
  assert.equal(L.parseWeight("0"), null); assert.equal(L.parseWeight("-5"), undefined); assert.equal(L.parseWeight("abc"), undefined);
  assert.equal(L.parseWeight("1e3"), undefined); assert.equal(L.parseWeight("1001"), undefined); assert.equal(L.parseWeight("80,"), 80);
});

// Registro
test("recarga conserva cada peso y cuál serie se tildó", () => {
  const st = L.initialExerciseState(ex({ exercise_logs: [{ weight_kg: 90, completed_sets: 2, measure_type: "reps", actual_reps: [8, null, 6], actual_seconds: null, actual_weights: [80, null, 90], rpe: 8 }] }));
  assert.deepEqual(st.sets, [S("80", "8"), S("", "8", false), S("90", "6")]); assert.equal(st.rpe, 8);
});
test("ida y vuelta payload → estado", () => {
  const st = { sets: [S("82,5", "8"), S("", "10"), S("90", "6", false)], rpe: 7 };
  const p = L.toLogPayload(ex(), st);
  assert.deepEqual(p.actual_weights, [82.5, null, null]); assert.deepEqual(p.actual_reps, [8, 10, null]); assert.equal(p.weight_kg, 82.5); assert.equal(p.completed_sets, 2); assert.equal(p.actual_seconds, null);
  const back = L.initialExerciseState(ex({ exercise_logs: [p] }));
  assert.deepEqual(back.sets.slice(0, 2), st.sets.slice(0, 2)); assert.equal(back.sets[2].checked, false);
});
test("log viejo se recarga como las primeras N series", () => {
  const st = L.initialExerciseState(ex({ exercise_logs: [{ weight_kg: 60, completed_sets: 2, measure_type: "reps", actual_reps: null, actual_seconds: null, actual_weights: null, rpe: null }] }));
  assert.deepEqual(st.sets.map(s => [s.weight, s.checked]), [["60", true], ["60", true], ["", false]]);
});
test("modo tiempo guarda solo segundos", () => {
  const e = ex({ measure_type: "time", target_reps: null, target_seconds: [30, 45, 60] });
  const p = L.toLogPayload(e, { sets: [S("", "30"), S("", "45"), S("5", "60")], rpe: null });
  assert.deepEqual([p.actual_reps, p.target_reps, p.actual_seconds, p.actual_weights], [null, null, [30, 45, 60], [null, null, 5]]);
});
const prev = { sets: [w(80, 8), w(82.5, 8)], best: { kind: "weight", value: 82.5 }, date: "" };
const open = (n, weight = "") => ({ sets: Array.from({ length: n }, () => S(weight, "8", false)), rpe: null });
test("tildar vacío toma la marca anterior", () => assert.equal(L.checkSet(ex(), open(3), 1, prev, false).set.weight, "82,5"));
test("0 fuerza peso corporal", () => assert.equal(L.toLogPayload(ex(), { sets: [L.checkSet(ex(), open(1, "0"), 0, prev, false).set], rpe: null }).actual_weights[0], null));
test("peso corporal sin historial", () => assert.ok(L.checkSet(ex(), open(1), 0, undefined, false).ok));
test("sugerido sigue la serie de hoy", () => { const st = open(3); st.sets[0] = S("85", "8"); assert.equal(L.suggestedWeight(st, 1, prev, false), 85); });
test("descarga sugiere 60%", () => assert.equal(L.suggestedWeight(open(3), 0, prev, true), 48));
test("rangos", () => {
  const c = (amount, o) => L.checkSet(ex(o), { sets: [S("", amount, false)], rpe: null }, 0, undefined, false).ok;
  assert.deepEqual(["0", "1", "30", "31", "", "5.5", "abc"].map(a => c(a)), [false, true, true, false, false, false, false]);
  assert.deepEqual(["2", "3", "300", "301"].map(a => c(a, { measure_type: "time" })), [false, true, true, false]);
});
test("marcas anteriores: última y mejor", () => {
  const m = L.buildPreviousMarks([
    log({ logged_at: "2026-11-01T15:00:00Z", actual_reps: [5], actual_weights: [100] }),
    log({ logged_at: "2026-11-08T15:00:00Z", actual_reps: [8], actual_weights: [80] }),
    log({ logged_at: "2026-11-10T15:00:00Z" }),
  ])["press"];
  assert.equal(m.sets[0].weight, 80); assert.equal(m.best.value, 100);
});

// Borrador
test("borrador sin sincronizar pisa lo del servidor", () => {
  const server = { e1: { sets: [S("", "8", false)], rpe: null } };
  const d = L.parseDraft(JSON.stringify({ state: { e1: { sets: [S("80", "8")], rpe: 8 }, otro: {} }, dirty: ["e1", "otro"], records: [] }), [ex()]);
  assert.deepEqual(d.dirty, ["e1"]); assert.equal(L.mergeDraft(server, d).e1.sets[0].weight, "80");
});
test("borrador ya sincronizado no pisa series del servidor", () => {
  const server = { e1: { sets: [S("90", "8"), S("", "8", false)], rpe: null } };
  const d = { state: { e1: { sets: [S("80", "8"), S("70", "8", false)], rpe: null } }, dirty: [], records: [] };
  assert.deepEqual(L.mergeDraft(server, d).e1.sets.map(s => s.weight), ["90", "70"]);
});
test("borrador corrupto se ignora", () => { assert.equal(L.parseDraft("{", [ex()]), null); assert.deepEqual(L.parseDraft('{"state":{"e1":{"sets":[{"weight":1}]}},"dirty":["e1"]}', [ex()]).dirty, []); });

// Redirecciones
test("safeNextPath", () => {
  assert.equal(L.safeNextPath("/dashboard/x?a=1"), "/dashboard/x?a=1");
  const bad = [null, "", "//evil.com", "/" + String.fromCharCode(92) + "evil.com", "https://evil.com", "@evil.com", ".evil.com", "/a" + String.fromCharCode(10), "/..//evil.com"];
  for (const b of bad) assert.equal(L.safeNextPath(b), "/dashboard", String(b));
});

fs.rmSync(out, { recursive: true, force: true });
console.log(`${passed} pruebas OK, ${failed.length} fallidas`);
process.exit(failed.length ? 1 : 0);
