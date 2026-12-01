import { ArrowRight, BatteryLow, Check, CircleCheckBig, Flame } from "lucide-react";
import Link from "next/link";
import { OnboardingModal } from "@/components/student/OnboardingModal";
import { Card } from "@/components/ui/Card";
import { CoachCta } from "@/components/shared/CoachCta";
import { Stat } from "@/components/ui/Stat";
import { formatNumber } from "@/lib/metrics";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StreakDay { date: string; label: string; trained: boolean; isToday: boolean }

export interface TodaySession {
  id: string;
  name: string;
  is_deload: boolean;
  routine_day_name?: string | null;
  status: string;
  exercises: { name: string; sets: number }[];
}

interface Props {
  profile: Profile;
  todaySession: TodaySession | null;
  trainedToday: boolean;
  trainedTodayName: string | null;
  nextSession: { id: string; name: string; scheduled_date: string; routine_day_name?: string | null } | null;
  streakDays: StreakDay[];
  cycleProgress: { total: number; completed: number; routineName: string } | null;
  week: { sessions: number; volume: number; streakWeeks: number };
  showOnboarding?: boolean;
  trainerName?: string;
}

const PREVIEW_EXERCISES = 4;

function longDate(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

export function StudentDashboard({
  profile, todaySession, trainedToday, trainedTodayName, nextSession, streakDays, cycleProgress, week,
  showOnboarding = false, trainerName = "Tu entrenador",
}: Props) {
  const firstName = profile.full_name?.split(" ")[0] || "";
  const pct = cycleProgress && cycleProgress.total > 0
    ? Math.round((cycleProgress.completed / cycleProgress.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      {showOnboarding && <OnboardingModal studentName={firstName || "Atleta"} trainerName={trainerName} />}

      <h1 className="text-2xl font-bold text-ink">
        {trainedToday ? "Listo por hoy" : "Hola"}{firstName && `, ${firstName}`}
      </h1>

      {todaySession ? (
        <TodayCard session={todaySession} />
      ) : trainedToday ? (
        <Card padding="lg" className="flex items-start gap-3">
          <CircleCheckBig className="h-6 w-6 flex-shrink-0 text-success" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold text-ink">{trainedTodayName ?? "Entrenamiento"} completado</p>
            {nextSession && (
              <p className="mt-1 text-sm text-ink-muted">
                Próximo: {nextSession.routine_day_name ?? nextSession.name}, {longDate(nextSession.scheduled_date)}.
              </p>
            )}
          </div>
        </Card>
      ) : nextSession ? (
        <Link href={`/dashboard/my-sessions/${nextSession.id}`} className="rounded-xl">
          <Card padding="lg" className="flex items-center gap-4 hover:border-line-strong">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-muted">Hoy descansás. Próximo entrenamiento</p>
              <p className="mt-1 truncate text-lg font-semibold text-ink">{nextSession.routine_day_name ?? nextSession.name}</p>
              <p className="text-sm text-ink-muted first-letter:uppercase">{longDate(nextSession.scheduled_date)}</p>
            </div>
            <ArrowRight className="h-5 w-5 flex-shrink-0 text-ink-muted" aria-hidden />
          </Card>
        </Link>
      ) : (
        <Card padding="lg" className="text-center">
          <p className="font-semibold text-ink">No tenés entrenamientos programados</p>
          <p className="mt-1 text-sm text-ink-muted">
            {profile.trainer_id
              ? "Cuando tu entrenador te asigne una rutina, la vas a ver acá."
              : "Elegí una de la biblioteca y se carga sola en tu calendario."}
          </p>
        </Card>
      )}

      {/* Sólo a quien no tiene entrenador: al que ya tiene uno no se le ofrece otro. */}
      {!profile.trainer_id && (
        <CoachCta fullName={profile.full_name} goal={profile.fitness_goal ?? null} />
      )}

      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">Últimos 7 días</h2>
          {week.streakWeeks > 0 && (
            <span className="flex items-center gap-1.5 text-sm font-medium tabular-nums text-warning">
              <Flame className="h-4 w-4" aria-hidden />
              {week.streakWeeks} {week.streakWeeks === 1 ? "semana" : "semanas seguidas"}
            </span>
          )}
        </div>
        <ol className="grid grid-cols-7 gap-1.5">
          {streakDays.map(d => (
            <li key={d.date} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "flex h-10 w-full items-center justify-center rounded-lg border",
                  d.trained ? "border-success/30 bg-success/15 text-success" : d.isToday ? "border-accent" : "border-line"
                )}
              >
                {d.trained && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
              </span>
              <span className={cn("text-xs", d.isToday ? "font-bold text-accent" : "text-ink-muted")}>{d.label}</span>
              <span className="sr-only">{d.trained ? "Entrenaste" : "Sin entrenamiento"}</span>
            </li>
          ))}
        </ol>
        <div className="grid grid-cols-2 gap-4 border-t border-line pt-4">
          <Stat label="Esta semana" value={week.sessions} unit={week.sessions === 1 ? "sesión" : "sesiones"} />
          <Stat label="Volumen semanal" value={formatNumber(week.volume)} unit="kg" />
        </div>
      </Card>

      {cycleProgress && (
        <Card className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="truncate text-base font-semibold text-ink">{cycleProgress.routineName}</h2>
            <span className="flex-shrink-0 text-sm font-semibold tabular-nums text-ink-muted">
              {cycleProgress.completed} de {cycleProgress.total}
            </span>
          </div>
          <div role="progressbar" aria-label="Avance del ciclo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
            className="h-2 overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full bg-accent-fill" style={{ width: `${pct}%` }} />
          </div>
        </Card>
      )}
    </div>
  );
}

function TodayCard({ session }: { session: TodaySession }) {
  const totalSets = session.exercises.reduce((n, e) => n + e.sets, 0);
  const hidden = session.exercises.length - PREVIEW_EXERCISES;

  return (
    <section aria-label="Entrenamiento de hoy" className="overflow-hidden rounded-2xl border border-accent/40 bg-surface">
      <div className="flex flex-col gap-1 p-5 pb-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent">
          Entrenar hoy
          {session.is_deload && (
            <span className="flex items-center gap-1 text-warning">
              <BatteryLow className="h-4 w-4" aria-hidden /> Descarga
            </span>
          )}
        </p>
        <h2 className="text-2xl font-bold leading-tight text-ink">{session.routine_day_name ?? session.name}</h2>
        <p className="text-sm tabular-nums text-ink-muted">
          {session.exercises.length} ejercicios · {totalSets} series
        </p>
      </div>
      {session.exercises.length > 0 && (
        <ul className="border-t border-line px-5 py-2">
          {session.exercises.slice(0, PREVIEW_EXERCISES).map((e, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="truncate text-ink">{e.name}</span>
              <span className="flex-shrink-0 tabular-nums text-ink-muted">{e.sets} series</span>
            </li>
          ))}
          {hidden > 0 && <li className="py-1.5 text-sm text-ink-muted">y {hidden} más</li>}
        </ul>
      )}
      <div className="p-4 pt-2">
        <Link
          href={`/dashboard/my-sessions/${session.id}`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-accent-fill text-lg font-bold text-white transition-colors hover:bg-accent-fill-hover"
        >
          Empezar <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
