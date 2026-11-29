/**
 * Estado del registro de una sesión y su conversión a la fila de exercise_logs.
 * Puro y sin React: se prueba en scripts/test-logic.mjs.
 */
import { bestMark, exerciseKey, performedSets, type BestMark, type LogRow, type PerformedSet } from "@/lib/metrics";
import { isValidActualRep, isValidActualSeconds, parseRepsText, REPS_RANGE, SECONDS_RANGE } from "@/lib/repsParsing";
import type { Exercise } from "@/lib/types";

export const MAX_WEIGHT_KG = 1000;

export interface SavedLog {
  weight_kg: number | null;
  completed_sets: number | null;
  measure_type: "reps" | "time";
  actual_reps: (number | null)[] | null;
  actual_seconds: (number | null)[] | null;
  actual_weights: (number | null)[] | null;
  rpe: number | null;
}

export interface TrainingExercise extends Exercise {
  exercise_logs: SavedLog[];
  exercise_library?: { youtube_url: string | null } | null;
}

export interface PreviousMark {
  sets: PerformedSet[];
  best: BestMark | null;
  date: string;
}

/** Marca anterior por exerciseKey(nombre). */
export type PreviousMarks = Record<string, PreviousMark>;

export interface SetState {
  weight: string;
  amount: string;
  checked: boolean;
}

export interface ExerciseState {
  sets: SetState[];
  rpe: number | null;
}

export type SessionState = Record<string, ExerciseState>;

/** "82,5" y "82.5" son válidos. null = vacío o 0 (peso corporal); undefined = inválido. */
export function parseWeight(text: string): number | null | undefined {
  const clean = text.trim().replace(",", ".");
  if (clean === "") return null;
  if (!/^[0-9]{1,4}([.][0-9]{0,2})?$/.test(clean)) return undefined;
  const n = Number(clean);
  if (n > MAX_WEIGHT_KG) return undefined;
  return n === 0 ? null : n;
}

function parseAmount(text: string): number | null {
  return /^[0-9]{1,3}$/.test(text.trim()) ? Number(text.trim()) : null;
}

/** Objetivo por serie: estructurado si existe; si no, el texto libre de rutinas viejas. */
export function targetAmounts(ex: Exercise): number[] {
  const structured = ex.measure_type === "time" ? ex.target_seconds : ex.target_reps;
  return structured ?? parseRepsText(ex.reps);
}

function targetFor(ex: Exercise, i: number): number {
  const target = targetAmounts(ex);
  return target[i] ?? target[target.length - 1] ?? (ex.measure_type === "time" ? 30 : 10);
}

const weightText = (n: number | null | undefined) => (n ? String(n).replace(".", ",") : "");

export function initialExerciseState(ex: TrainingExercise): ExerciseState {
  const log = ex.exercise_logs?.[0];
  const actual = ex.measure_type === "time" ? log?.actual_seconds : log?.actual_reps;
  const hasActual = !!actual?.some(v => v !== null);
  const count = Math.max(ex.sets || 1, actual?.length ?? 0, 1);

  return {
    sets: Array.from({ length: count }, (_, i) => {
      const checked = hasActual ? actual![i] != null : i < (log?.completed_sets ?? 0);
      // Logs sin peso por serie (anteriores a v42): solo se conoce el máximo
      const weight = log?.actual_weights ? log.actual_weights[i] : checked ? log?.weight_kg : null;
      return { weight: weightText(weight), amount: String(actual?.[i] ?? targetFor(ex, i)), checked };
    }),
    rpe: log?.rpe ?? null,
  };
}

export function initialSessionState(exercises: TrainingExercise[]): SessionState {
  return Object.fromEntries(exercises.map(ex => [ex.id, initialExerciseState(ex)]));
}

/**
 * Peso que se propone para una serie vacía: el de la última serie de hoy con
 * peso; si no hay, el de la misma serie la vez anterior (60% en descarga).
 */
export function suggestedWeight(
  state: ExerciseState, i: number, previous: PreviousMark | undefined, isDeload: boolean
): number | null {
  for (let j = i - 1; j >= 0; j--) {
    if (!state.sets[j].checked) continue;
    return parseWeight(state.sets[j].weight) ?? null;
  }
  const prev = previous?.sets[i] ?? previous?.sets[previous.sets.length - 1];
  if (!prev?.weight) return null;
  return isDeload ? Math.round(prev.weight * 0.6 * 2) / 2 : prev.weight;
}

export type CheckResult = { ok: true; set: SetState } | { ok: false; field: "weight" | "amount"; message: string };

/** Valida y completa la serie al tildarla. Peso vacío toma el sugerido; 0 es peso corporal. */
export function checkSet(
  ex: Exercise, state: ExerciseState, i: number, previous: PreviousMark | undefined, isDeload: boolean
): CheckResult {
  const set = state.sets[i];
  const isTime = ex.measure_type === "time";
  const range = isTime ? SECONDS_RANGE : REPS_RANGE;

  if (parseWeight(set.weight) === undefined) {
    return { ok: false, field: "weight", message: "Revisá el peso: usá solo números, por ejemplo 82,5." };
  }
  const amount = parseAmount(set.amount);
  if (amount === null || !(isTime ? isValidActualSeconds(amount) : isValidActualRep(amount))) {
    return {
      ok: false, field: "amount",
      message: `Ingresá entre ${range.min} y ${range.max} ${isTime ? "segundos" : "repeticiones"}.`,
    };
  }
  const weight = set.weight.trim() === ""
    ? weightText(suggestedWeight(state, i, previous, isDeload))
    : set.weight;
  return { ok: true, set: { weight, amount: String(amount), checked: true } };
}

export interface LogPayload {
  weight_kg: number | null;
  completed_sets: number;
  measure_type: "reps" | "time";
  target_reps: number[] | null;
  actual_reps: (number | null)[] | null;
  target_seconds: number[] | null;
  actual_seconds: (number | null)[] | null;
  actual_weights: (number | null)[];
  rpe: number | null;
}

/** Arrays alineados por serie; null en las no tildadas. weight_kg = máximo (compatibilidad). */
export function toLogPayload(ex: Exercise, state: ExerciseState): LogPayload {
  const isTime = ex.measure_type === "time";
  const amounts = state.sets.map(s => (s.checked ? parseAmount(s.amount) : null));
  const weights = state.sets.map(s => (s.checked ? parseWeight(s.weight) ?? null : null));
  const loaded = weights.filter((w): w is number => w !== null);
  const target = targetAmounts(ex);
  const targets = target.length > 0 ? target : null;

  return {
    weight_kg: loaded.length > 0 ? Math.max(...loaded) : null,
    completed_sets: state.sets.filter(s => s.checked).length,
    measure_type: isTime ? "time" : "reps",
    target_reps: isTime ? null : targets,
    actual_reps: isTime ? null : amounts,
    target_seconds: isTime ? targets : null,
    actual_seconds: isTime ? amounts : null,
    actual_weights: weights,
    rpe: state.rpe,
  };
}

/** Series tildadas en pantalla, en el formato de las métricas. */
export function stateSets(ex: Exercise, state: ExerciseState): PerformedSet[] {
  const isTime = ex.measure_type === "time";
  return state.sets.filter(s => s.checked).map(s => {
    const amount = parseAmount(s.amount);
    return {
      weight: parseWeight(s.weight) ?? null,
      reps: isTime ? null : amount,
      seconds: isTime ? amount : null,
    };
  });
}

export function isExerciseDone(state: ExerciseState | undefined): boolean {
  return !!state && state.sets.length > 0 && state.sets.every(s => s.checked);
}

/** Última vez y mejor marca histórica de cada ejercicio (logs de otras sesiones). */
export function buildPreviousMarks(logs: LogRow[]): PreviousMarks {
  const marks: PreviousMarks = {};
  const allSets: Record<string, PerformedSet[]> = {};
  for (const log of [...logs].sort((a, b) => b.logged_at.localeCompare(a.logged_at))) {
    const sets = performedSets(log);
    if (sets.length === 0) continue;
    const key = exerciseKey(log.exercise.name);
    allSets[key] = [...(allSets[key] ?? []), ...sets];
    marks[key] ??= { sets, best: null, date: log.logged_at };
  }
  for (const key of Object.keys(marks)) marks[key].best = bestMark(allSets[key]);
  return marks;
}

// ── Borrador local ───────────────────────────────────────────────────────────

export interface Draft {
  state: SessionState;
  /** Ejercicios con cambios que todavía no llegaron al servidor */
  dirty: string[];
  /** Ejercicios cuyo récord ya se anunció en esta sesión */
  records: string[];
}

export function parseDraft(raw: string | null, exercises: TrainingExercise[]): Draft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as Draft;
    const ids = new Set(exercises.map(e => e.id));
    const state: SessionState = {};
    for (const [id, s] of Object.entries(draft.state ?? {})) {
      const valid = ids.has(id) && Array.isArray(s.sets) && s.sets.length > 0 && s.sets.every(
        x => typeof x.weight === "string" && typeof x.amount === "string" && typeof x.checked === "boolean"
      );
      if (valid) state[id] = { sets: s.sets, rpe: typeof s.rpe === "number" ? s.rpe : null };
    }
    const keep = (list: unknown) => (Array.isArray(list) ? list.filter(id => ids.has(id)) : []) as string[];
    return { state, dirty: keep(draft.dirty).filter(id => state[id]), records: keep(draft.records) };
  } catch {
    return null;
  }
}

/** Solo lo no sincronizado pisa lo del servidor: un borrador viejo no puede borrar datos. */
export function mergeDraft(server: SessionState, draft: Draft | null): SessionState {
  if (!draft) return server;
  const merged = { ...server };
  for (const [id, local] of Object.entries(draft.state)) {
    if (!merged[id]) continue;
    if (draft.dirty.includes(id)) {
      merged[id] = local;
    } else if (local.sets.length === merged[id].sets.length) {
      // Texto escrito y no tildado: nunca se guardó en el servidor, se conserva
      merged[id] = {
        ...merged[id],
        sets: merged[id].sets.map((s, i) => (s.checked || local.sets[i].checked ? s : local.sets[i])),
      };
    }
  }
  return merged;
}
