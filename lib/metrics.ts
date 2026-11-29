/**
 * Única fuente de verdad para volumen, récords y constancia. Funciones puras,
 * sin Supabase: se usan igual en el servidor, en el registro de series y en
 * los gráficos.
 */
import { addDays, dateStrAR, mondayOf } from "@/lib/dates";
import { parseRepsText } from "@/lib/repsParsing";

export type MeasureType = "reps" | "time";

/** Fila de exercise_logs (con su ejercicio) en la forma mínima que usan las métricas. */
export interface LogRow {
  session_id: string;
  logged_at: string;
  weight_kg: number | null;
  completed_sets: number | null;
  measure_type: MeasureType;
  actual_reps: (number | null)[] | null;
  actual_seconds: (number | null)[] | null;
  actual_weights?: (number | null)[] | null;
  rpe: number | null;
  exercise: { name: string; reps: string; muscle_group: string | null };
}

/** Serie realmente hecha. `weight` null = peso corporal. */
export interface PerformedSet {
  weight: number | null;
  reps: number | null;
  seconds: number | null;
}

/** Los ejercicios se comparan por nombre: entre ciclos cambian de id. */
export function exerciseKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-AR");
}

/**
 * Series hechas de un log.
 * - Con actual_reps/actual_seconds: una serie por cada valor no nulo; su peso
 *   es el de actual_weights (v42) o, en logs anteriores, el máximo guardado.
 * - Logs viejos o cargados por el entrenador (solo completed_sets): se asumen
 *   las reps objetivo del texto de la rutina.
 */
export function performedSets(log: LogRow): PerformedSet[] {
  const isTime = log.measure_type === "time";
  const actual = isTime ? log.actual_seconds : log.actual_reps;

  if (actual?.some(v => v !== null)) {
    return actual.flatMap((value, i) => {
      if (value === null) return [];
      const weight = log.actual_weights ? log.actual_weights[i] ?? null : log.weight_kg;
      return [{ weight, reps: isTime ? null : value, seconds: isTime ? value : null }];
    });
  }

  const target = parseRepsText(log.exercise.reps);
  return Array.from({ length: Math.max(log.completed_sets ?? 0, 0) }, (_, i) => {
    const value = target[i] ?? target[target.length - 1] ?? null;
    return { weight: log.weight_kg, reps: isTime ? null : value, seconds: isTime ? value : null };
  });
}

/** kg × reps. El peso corporal y el tiempo no suman volumen. */
export function setVolume(set: PerformedSet): number {
  return set.weight && set.reps ? set.weight * set.reps : 0;
}

export function setsVolume(sets: PerformedSet[]): number {
  return sets.reduce((sum, s) => sum + setVolume(s), 0);
}

/** 1RM estimado (Epley). Por encima de 12 reps la fórmula deja de ser confiable. */
export function estimateOneRepMax(weight: number, reps: number): number | null {
  if (weight <= 0 || reps < 1 || reps > 12) return null;
  const value = reps === 1 ? weight : weight * (1 + reps / 30);
  return Math.round(value * 10) / 10;
}

// ── Récords ──────────────────────────────────────────────────────────────────

export type RecordKind = "weight" | "reps" | "time";

export interface BestMark {
  kind: RecordKind;
  value: number;
}

/**
 * Mejor marca de un grupo de series: peso si alguna llevó peso; si todas fueron
 * con peso corporal, más reps; en ejercicios por tiempo, más segundos.
 */
export function bestMark(sets: PerformedSet[]): BestMark | null {
  const max = (values: (number | null)[]) => Math.max(0, ...values.map(v => v ?? 0));
  const seconds = max(sets.map(s => s.seconds));
  const weight = max(sets.map(s => (s.reps ? s.weight : null)));
  if (seconds > 0) return { kind: "time", value: seconds };
  if (weight > 0) return { kind: "weight", value: weight };
  const reps = max(sets.map(s => s.reps));
  return reps > 0 ? { kind: "reps", value: reps } : null;
}

/** La primera vez que se hace un ejercicio es referencia, no récord. */
export function isRecord(current: BestMark | null, previous: BestMark | null): boolean {
  return !!current && !!previous && current.kind === previous.kind && current.value > previous.value;
}

export interface PersonalRecord extends BestMark {
  exerciseName: string;
  muscleGroup: string | null;
  date: string;
  oneRepMax: number | null;
  /** Superó una marca anterior (no es solo el primer registro) */
  improved: boolean;
}

const byDate = (a: LogRow, b: LogRow) => a.logged_at.localeCompare(b.logged_at);

export function personalRecords(logs: LogRow[]): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>();
  for (const log of [...logs].sort(byDate)) {
    const sets = performedSets(log);
    const mark = bestMark(sets);
    if (!mark) continue;
    const key = exerciseKey(log.exercise.name);
    const current = records.get(key);
    const oneRepMax = sets.reduce<number | null>((best, s) => {
      const est = s.weight && s.reps ? estimateOneRepMax(s.weight, s.reps) : null;
      return est !== null && est > (best ?? 0) ? est : best;
    }, current?.oneRepMax ?? null);

    // Pasar de peso corporal a cargar peso cambia la unidad del récord
    const switched = current?.kind === "reps" && mark.kind === "weight";
    if (!current || switched || isRecord(mark, current)) {
      records.set(key, {
        ...mark,
        exerciseName: log.exercise.name,
        muscleGroup: log.exercise.muscle_group,
        date: dateStrAR(new Date(log.logged_at)),
        oneRepMax,
        improved: !!current && !switched,
      });
    } else {
      current.oneRepMax = oneRepMax;
    }
  }
  return Array.from(records.values()).sort((a, b) => b.date.localeCompare(a.date));
}

// ── Series semanales ─────────────────────────────────────────────────────────

/** Los últimos `count` lunes, incluido el de la semana en curso, del más viejo al más nuevo. */
export function lastWeeks(today: string, count: number): string[] {
  const current = mondayOf(today);
  return Array.from({ length: count }, (_, i) => addDays(current, -7 * (count - 1 - i)));
}

export interface WeekPoint {
  week: string;
  value: number;
}

const logWeek = (log: LogRow) => mondayOf(dateStrAR(new Date(log.logged_at)));

/** Volumen por semana; las semanas sin entrenar van en 0. */
export function weeklyVolume(logs: LogRow[], weeks: string[]): WeekPoint[] {
  const totals = new Map(weeks.map(w => [w, 0]));
  for (const log of logs) {
    const week = logWeek(log);
    if (totals.has(week)) totals.set(week, totals.get(week)! + setsVolume(performedSets(log)));
  }
  return weeks.map(week => ({ week, value: Math.round(totals.get(week)!) }));
}

/** Sesiones completadas por semana, según su fecha programada. */
export function weeklySessions(completedDates: string[], weeks: string[]): WeekPoint[] {
  const totals = new Map(weeks.map(w => [w, 0]));
  for (const date of completedDates) {
    const week = mondayOf(date);
    if (totals.has(week)) totals.set(week, totals.get(week)! + 1);
  }
  return weeks.map(week => ({ week, value: totals.get(week)! }));
}

/** Semanas seguidas con al menos un entrenamiento. La semana en curso no corta la racha. */
export function weekStreak(points: WeekPoint[]): number {
  let streak = 0;
  for (let i = points.length - 1; i >= 0; i--) {
    if (points[i].value > 0) streak++;
    else if (i < points.length - 1) break;
  }
  return streak;
}

export interface ExerciseTrend {
  name: string;
  muscleGroup: string | null;
  kind: RecordKind;
  /** Mejor marca de cada semana entrenada y cantidad de series */
  points: (WeekPoint & { sets: number })[];
}

/** Evolución de la mejor marca semanal por ejercicio. */
export function exerciseTrends(logs: LogRow[]): ExerciseTrend[] {
  const byExercise = new Map<string, LogRow[]>();
  for (const log of [...logs].sort(byDate)) {
    const key = exerciseKey(log.exercise.name);
    byExercise.set(key, [...(byExercise.get(key) ?? []), log]);
  }

  return Array.from(byExercise.values()).flatMap(rows => {
    const overall = bestMark(rows.flatMap(performedSets));
    if (!overall) return [];
    const weeks = new Map<string, { value: number; sets: number }>();
    for (const log of rows) {
      const sets = performedSets(log);
      const mark = bestMark(sets);
      if (!mark || mark.kind !== overall.kind) continue;
      const week = logWeek(log);
      const prev = weeks.get(week);
      weeks.set(week, {
        value: Math.max(prev?.value ?? 0, mark.value),
        sets: (prev?.sets ?? 0) + sets.length,
      });
    }
    const last = rows[rows.length - 1];
    return [{
      name: last.exercise.name,
      muscleGroup: last.exercise.muscle_group,
      kind: overall.kind,
      points: Array.from(weeks, ([week, v]) => ({ week, ...v })).sort((a, b) => a.week.localeCompare(b.week)),
    }];
  }).sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name));
}

export function averageRpe(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && v > 0);
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}

// ── Formato ──────────────────────────────────────────────────────────────────

const decimal = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

export function formatNumber(n: number): string {
  return decimal.format(n);
}

export function formatMark(mark: BestMark): string {
  if (mark.kind === "weight") return `${formatNumber(mark.value)} kg`;
  return mark.kind === "time" ? `${mark.value}″` : `${mark.value} reps`;
}

export function formatSet(set: PerformedSet): string {
  const amount = set.seconds !== null ? `${set.seconds}″` : `${set.reps ?? "–"}`;
  return set.weight ? `${formatNumber(set.weight)} × ${amount}` : amount;
}
