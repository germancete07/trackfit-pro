import { ArrowRight, BatteryLow, CalendarDays, Check, ClipboardList } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { todayAR } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface SessionRow {
  id: string;
  name: string;
  scheduled_date: string | null;
  status: string;
  cycle_day: number | null;
  is_deload: boolean;
  routine_day_name: string | null;
}

const COLUMNS = "id, name, scheduled_date, status, cycle_day, is_deload, routine_day_name";

function dateText(date: string | null) {
  if (!date) return "Sin fecha";
  return new Date(date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
}

export default async function MyRoutinesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const today = todayAR();
  const { data: assignment } = await supabase
    .from("routine_assignments")
    .select("id, trainer_id, session_templates(name)")
    .eq("student_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  const [{ data: cycleRows }, { data: standaloneRows }, { data: profile }] = await Promise.all([
    assignment
      ? supabase.from("sessions").select(COLUMNS).eq("assignment_id", assignment.id).neq("status", "cancelled").order("scheduled_date")
      : Promise.resolve({ data: [] }),
    supabase.from("sessions").select(COLUMNS).eq("student_id", user.id).is("assignment_id", null)
      .neq("status", "cancelled").order("scheduled_date", { ascending: false }).limit(30),
    supabase.from("profiles").select("trainer_id").eq("id", user.id).single(),
  ]);

  const cycle = (cycleRows ?? []) as SessionRow[];
  const standalone = (standaloneRows ?? []) as SessionRow[];
  const done = cycle.filter(s => s.status === "completed");
  const pending = cycle.filter(s => s.status !== "completed" && s.scheduled_date !== null);
  const todaySession = pending.find(s => s.scheduled_date === today);
  const missed = pending.filter(s => s.scheduled_date! < today).slice(-3).reverse();
  const upcoming = pending.filter(s => s.scheduled_date! > today).slice(0, 8);
  const pct = cycle.length > 0 ? Math.round((done.length / cycle.length) * 100) : 0;
  const routineName = (assignment?.session_templates as { name?: string } | null)?.name ?? "Ciclo actual";

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Rutinas</h1>
        <Link href="/dashboard/calendar" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">
          <CalendarDays className="h-5 w-5" aria-hidden /> Calendario
        </Link>
      </div>

      {assignment ? (
        <>
          <Card className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="truncate text-lg font-semibold text-ink">{routineName}</h2>
              <span className="flex-shrink-0 text-sm font-semibold tabular-nums text-ink-muted">{done.length} de {cycle.length}</span>
            </div>
            <div role="progressbar" aria-label="Avance del ciclo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
              className="h-2 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full rounded-full bg-accent-fill" style={{ width: `${pct}%` }} />
            </div>
          </Card>

          {todaySession && (
            <Link
              href={`/dashboard/my-sessions/${todaySession.id}`}
              className="flex items-center gap-4 rounded-2xl border border-accent/40 bg-surface p-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent">Hoy</span>
                <span className="block truncate text-xl font-bold text-ink">{todaySession.routine_day_name ?? todaySession.name}</span>
                {todaySession.is_deload && <Deload />}
              </span>
              <span className="flex min-h-12 items-center gap-2 rounded-xl bg-accent-fill px-4 font-bold text-white">
                {todaySession.status === "active" ? "Seguir" : "Entrenar"} <ArrowRight className="h-5 w-5" aria-hidden />
              </span>
            </Link>
          )}

          <SessionList title="Pendientes de días anteriores" sessions={missed} />
          <SessionList title="Próximas" sessions={upcoming} />
          <SessionList title="Completadas" sessions={done.slice(-10).reverse()} completed />
        </>
      ) : (
        <Card padding="lg" className="flex flex-col items-center gap-2 py-12 text-center">
          <ClipboardList className="h-9 w-9 text-ink-muted" aria-hidden />
          <p className="font-semibold text-ink">No tenés una rutina activa</p>
          <p className="max-w-xs text-sm text-ink-muted">
            {profile?.trainer_id
              ? "Cuando tu entrenador te asigne una, la vas a ver acá."
              : "Pronto vas a poder elegir una rutina de la biblioteca."}
          </p>
        </Card>
      )}

      <SessionList title="Entrenamientos sueltos" sessions={standalone} />
    </div>
  );
}

function Deload() {
  return (
    <span className="mt-1 flex items-center gap-1 text-xs font-medium text-warning">
      <BatteryLow className="h-4 w-4" aria-hidden /> Semana de descarga
    </span>
  );
}

function SessionList({ title, sessions, completed = false }: { title: string; sessions: SessionRow[]; completed?: boolean }) {
  if (sessions.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold text-ink">{title}</h2>
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {sessions.map(s => {
          const isDone = completed || s.status === "completed";
          return (
            <li key={s.id}>
              <Link href={`/dashboard/my-sessions/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-ink/5">
                <span
                  className={cn(
                    "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                    isDone ? "bg-success/15 text-success" : "bg-ink/5 text-ink-muted"
                  )}
                  aria-hidden
                >
                  {isDone ? <Check className="h-4 w-4" strokeWidth={3} /> : s.cycle_day ?? "–"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{s.routine_day_name ?? s.name}</span>
                  <span className="block text-xs text-ink-muted first-letter:uppercase">{dateText(s.scheduled_date)}</span>
                </span>
                {s.is_deload && <Badge variant="warning">Descarga</Badge>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
