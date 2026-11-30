import type { SupabaseClient } from "@supabase/supabase-js";
import { dateStrAR, todayAR } from "@/lib/dates";
import {
  averageRpe, exerciseTrends, lastWeeks, personalRecords, weekStreak, weeklySessions, weeklyVolume,
  type ExerciseTrend, type LogRow, type PersonalRecord, type WeekPoint,
} from "@/lib/metrics";

const COLUMNS =
  "session_id, logged_at, weight_kg, completed_sets, measure_type, actual_reps, actual_seconds, actual_weights, rpe, exercise:exercises!inner(name, reps, muscle_group)";
// PostgREST corta en 1000 filas por pedido
const PAGE = 1000;
const MAX_PAGES = 10;
export const PROGRESS_WEEKS = 8;

interface LogFilter {
  since?: string;
  exceptSessionId?: string;
  exerciseNames?: string[];
}

/** Valor de un filtro `in` de PostgREST con comillas y barras escapadas. */
function quotedList(values: string[]): string {
  const backslash = String.fromCharCode(92);
  const escape = (v: string) =>
    v.split(backslash).join(backslash + backslash).split('"').join(backslash + '"');
  return `(${values.map(v => `"${escape(v)}"`).join(",")})`;
}

/** Logs de un alumno. La pertenencia la decide RLS: usar el cliente de la sesión. */
export async function fetchLogs(supabase: SupabaseClient, studentId: string, filter: LogFilter = {}): Promise<LogRow[]> {
  const rows: LogRow[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    let query = supabase.from("exercise_logs").select(COLUMNS).eq("student_id", studentId);
    if (filter.since) query = query.gte("logged_at", filter.since);
    if (filter.exceptSessionId) query = query.neq("session_id", filter.exceptSessionId);
    if (filter.exerciseNames) query = query.filter("exercise.name", "in", quotedList(filter.exerciseNames));
    const { data, error } = await query
      .order("logged_at", { ascending: false })
      .order("id")
      .range(page * PAGE, (page + 1) * PAGE - 1);
    if (error) {
      console.error("[fetchLogs]", error.message);
      break;
    }
    rows.push(...((data ?? []) as unknown as LogRow[]));
    if ((data ?? []).length < PAGE) break;
  }
  return rows;
}

export interface RpePoint {
  date: string;
  value: number;
}

/**
 * Datos del panel de progreso. Es el contrato que en la Fase 4 se usa como
 * ProgressSnapshot para comparar períodos: mantenerlo serializable.
 */
export interface ProgressData {
  version: 1;
  weeks: string[];
  volume: WeekPoint[];
  sessions: WeekPoint[];
  streakWeeks: number;
  records: PersonalRecord[];
  trends: ExerciseTrend[];
  rpe: RpePoint[];
}

export function buildProgress(logs: LogRow[], completedDates: string[], today: string): ProgressData {
  const weeks = lastWeeks(today, PROGRESS_WEEKS);
  const recent = logs.filter(l => dateStrAR(new Date(l.logged_at)) >= weeks[0]);

  const bySession = new Map<string, LogRow[]>();
  for (const log of recent) bySession.set(log.session_id, [...(bySession.get(log.session_id) ?? []), log]);
  const rpe = Array.from(bySession.values()).flatMap(rows => {
    const value = averageRpe(rows.map(r => r.rpe));
    return value === null ? [] : [{ date: dateStrAR(new Date(rows[0].logged_at)), value }];
  }).sort((a, b) => a.date.localeCompare(b.date));

  return {
    version: 1,
    weeks,
    volume: weeklyVolume(recent, weeks),
    sessions: weeklySessions(completedDates, weeks),
    // La racha mira un año, no solo las semanas del gráfico
    streakWeeks: weekStreak(weeklySessions(completedDates, lastWeeks(today, 52))),
    records: personalRecords(logs),
    trends: exerciseTrends(recent),
    rpe,
  };
}

export async function fetchProgress(supabase: SupabaseClient, studentId: string): Promise<ProgressData> {
  const today = todayAR();
  const yearStart = lastWeeks(today, 52)[0];
  const [logs, { data: sessions }] = await Promise.all([
    fetchLogs(supabase, studentId),
    supabase
      .from("sessions")
      .select("scheduled_date")
      .eq("student_id", studentId)
      .eq("status", "completed")
      .gte("scheduled_date", yearStart)
      .limit(1000),
  ]);
  const dates = (sessions ?? []).map(s => s.scheduled_date as string | null).filter((d): d is string => !!d);
  return buildProgress(logs, dates, today);
}
