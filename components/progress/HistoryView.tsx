import { WeeklyLoadChart } from "@/components/trainer/WeeklyLoadChart";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { todayAR } from "@/lib/dates";
import { formatNumber, formatSet, lastWeeks, performedSets, weeklyVolume, type LogRow } from "@/lib/metrics";
import { PROGRESS_WEEKS } from "@/lib/progressData";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

const SHOWN = 20;

interface HistoryLog extends LogRow {
  id: string;
  comment: string | null;
  exercise: LogRow["exercise"] & {
    session: { name: string; logged_by_trainer: boolean; is_manual: boolean } | null;
  };
}

/** Historial de registros. RLS decide si el usuario puede ver a ese alumno. */
export async function HistoryView({ studentId, emptyText }: { studentId: string; emptyText: string }) {
  const supabase = await createClient();
  const weeks = lastWeeks(todayAR(), PROGRESS_WEEKS);

  const { data } = await supabase
    .from("exercise_logs")
    .select("id, session_id, logged_at, weight_kg, completed_sets, measure_type, actual_reps, actual_seconds, actual_weights, rpe, comment, exercise:exercises!inner(name, reps, muscle_group, session:sessions(name, logged_by_trainer, is_manual))")
    .eq("student_id", studentId)
    .gte("logged_at", `${weeks[0]}T03:00:00Z`)
    .order("logged_at", { ascending: false })
    .limit(1000);
  const logs = (data ?? []) as unknown as HistoryLog[];

  if (logs.length === 0) {
    return <Card padding="lg" className="py-12 text-center text-ink-muted">{emptyText}</Card>;
  }

  return (
    <>
      <WeeklyLoadChart weeks={weeklyVolume(logs, weeks)} />
      <section>
        <h2 className="mb-2 text-base font-semibold text-ink">Registros recientes</h2>
        <ul className="flex flex-col gap-2">
          {logs.slice(0, SHOWN).map(log => {
            const sets = performedSets(log);
            const session = log.exercise.session;
            return (
              <li key={log.id}>
                <Card className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{log.exercise.name}</p>
                      <p className="truncate text-xs text-ink-muted">{session?.name} · {formatDate(log.logged_at)}</p>
                    </div>
                    {log.rpe !== null && <Badge className="tabular-nums">RPE {formatNumber(log.rpe)}</Badge>}
                  </div>
                  {sets.length > 0 && (
                    <p className="text-sm tabular-nums text-ink">
                      {sets.map(formatSet).join("  ·  ")}
                      {sets.some(s => s.weight) && <span className="text-ink-muted"> (kg × reps)</span>}
                    </p>
                  )}
                  {log.comment && <p className="text-sm text-ink-muted">{log.comment}</p>}
                  {session?.is_manual
                    ? <Badge variant="warning" className="self-start">Manual</Badge>
                    : session?.logged_by_trainer && <Badge variant="info" className="self-start">Cargado por entrenador</Badge>}
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
