import { ChartColumn, Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { TrainerOnboardingModal } from "@/components/trainer/TrainerOnboardingModal";
import { ActiveStudentList } from "@/components/trainer/ActiveStudentList";
import type { Profile } from "@/lib/types";

interface StudentWithStatus {
  id: string;
  full_name: string;
  avatar_url: string | null;
  trainedToday: boolean;
  todaySessionName: string | null;
  todaySessionTime: string | null;
  status: "green" | "yellow" | "gray" | "red";
  daysWithoutTraining: number | null;
  hasRoutineToday: boolean;
}

interface TrainerStats {
  unreadMessages: number;
  weeklyCompleted: number;
  pendingCorrections: number;
}

interface Props {
  profile: Profile;
  students: StudentWithStatus[];
  stats: TrainerStats;
  activeStudents: number;
  showOnboarding?: boolean;
}


const actionClass =
  "flex min-h-14 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-line-strong";

function statusSubline(s: StudentWithStatus): { text: string; className: string } {
  if (s.status === "green" && s.todaySessionName) {
    const suffix = s.todaySessionTime ? ` · ${s.todaySessionTime}` : "";
    return { text: `${s.todaySessionName}${suffix}`, className: "text-success" };
  }
  if (s.status === "yellow") {
    return { text: "Rutina pendiente hoy", className: "text-warning" };
  }
  if (s.status === "red") {
    const days = s.daysWithoutTraining ?? 0;
    return { text: `Sin entrenar hace ${days > 90 ? "varios" : days} día${days !== 1 ? "s" : ""}`, className: "text-danger" };
  }
  return { text: "Sin rutina hoy", className: "text-ink-muted" };
}

export function TrainerDashboard({ profile, students, stats, activeStudents, showOnboarding }: Props) {
  const firstName = profile.full_name?.split(" ")[0] || "Entrenador";
  const trainedCount = students.filter(s => s.trainedToday).length;
  const totalStudents = students.length;

  // Mini trial banner: only show when ≤7 days left on trial
  const trialDaysLeft = profile.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(profile.trial_ends_at).getTime() - Date.now()) / 86400000))
    : null;
  const showTrialBanner = trialDaysLeft !== null && trialDaysLeft <= 7 && trialDaysLeft > 0;

  return (
    <>
      {showOnboarding && (
        <TrainerOnboardingModal
          userId={profile.id}
          initialSpaceName={profile.space_name}
        />
      )}
    <div className="px-4 py-5 flex flex-col gap-5">
      {/* Urgent trial banner — only ≤7 days remaining */}
      {showTrialBanner && (
        <Link href="/dashboard/settings">
          <div
            className="flex items-center justify-between rounded-2xl px-4 py-3 text-sm"
            style={{ background: "rgba(245,158,11,0.10)", border: "0.5px solid rgba(245,158,11,0.30)" }}
          >
            <span className="font-medium text-warning">
              Tu prueba gratuita vence en <strong>{trialDaysLeft} {trialDaysLeft === 1 ? "día" : "días"}</strong>
            </span>
            <span className="font-bold text-warning underline underline-offset-2">Suscribirte</span>
          </div>
        </Link>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Hola, {firstName}</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            {totalStudents === 0
              ? "Todavía no tenés alumnos."
              : `${trainedCount} de ${totalStudents} ${totalStudents === 1 ? "alumno entrenó" : "alumnos entrenaron"} hoy`}
          </p>
        </div>
        <Link href="/dashboard/stats" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">
          <ChartColumn className="h-5 w-5" aria-hidden /> Estadísticas
        </Link>
      </div>

      <Card className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        <Stat label="Entrenaron hoy" value={trainedCount} />
        <Stat label="Sesiones esta semana" value={stats.weeklyCompleted} />
        <Link href="/dashboard/chat" className="rounded-lg"><Stat label="Mensajes sin leer" value={stats.unreadMessages} /></Link>
        <Link href="/dashboard/corrections" className="rounded-lg"><Stat label="Videos por corregir" value={stats.pendingCorrections} /></Link>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/dashboard/templates/new" className={actionClass}>
          <Plus className="h-5 w-5 text-accent" aria-hidden /> Nueva rutina
        </Link>
        <Link href="/dashboard/students/new" className={actionClass}>
          <UserPlus className="h-5 w-5 text-accent" aria-hidden /> Nuevo alumno
        </Link>
      </div>

      {/* Students */}
      {totalStudents > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-ink">Alumnos hoy</h2>
            <Link href="/dashboard/students" className="flex min-h-11 items-center text-sm font-semibold text-accent">Ver todos</Link>
          </div>
          <ActiveStudentList
            students={students.slice(0, 8).map(s => {
              const sub = statusSubline(s);
              return {
                id: s.id,
                full_name: s.full_name,
                avatar_url: s.avatar_url,
                status: s.status,
                subText: sub.text,
                subClass: sub.className,
              };
            })}
          />
        </section>
      )}

      {/* Empty state */}
      {totalStudents === 0 && (
        <Card padding="lg" className="text-center flex flex-col items-center gap-3">
          <p className="text-sm text-ink-muted">Todavía no tenés alumnos registrados.</p>
          <Link href="/dashboard/students/new">
            <Button size="sm">Agregar primer alumno</Button>
          </Link>
        </Card>
      )}
    </div>
    </>
  );
}
