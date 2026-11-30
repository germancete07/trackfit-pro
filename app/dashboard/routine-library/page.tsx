import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Dumbbell, Filter, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { todayAR } from "@/lib/dates";
import type { TrainingGoal, TrainingLevel } from "@/lib/types";
import { AssignRoutineSheet } from "./AssignRoutineSheet";

export const metadata = { title: "Biblioteca de rutinas · TrackFit Pro" };

const GOALS: [TrainingGoal, string][] = [
  ["hipertrofia", "Hipertrofia"],
  ["fuerza", "Fuerza"],
  ["recomposicion", "Recomposición"],
  ["resistencia", "Resistencia"],
];

const LEVELS: [TrainingLevel, string][] = [
  ["beginner", "Principiante"],
  ["intermediate", "Intermedio"],
  ["advanced", "Avanzado"],
];

const DAY_OPTIONS = ["2", "3", "4", "5"];

const EQUIPMENT: [string, string][] = [
  ["peso_corporal", "Peso corporal"],
  ["mancuernas", "Mancuernas"],
  ["barra", "Barra"],
  ["maquina", "Máquinas"],
  ["polea", "Poleas"],
  ["kettlebell", "Kettlebell"],
];

const LEVEL_LABEL: Record<string, string> = Object.fromEntries(LEVELS);
const GOAL_LABEL: Record<string, string> = Object.fromEntries(GOALS);

type Search = { goal?: string; level?: string; days?: string; equip?: string };

/** Link de filtro que conmuta un valor conservando el resto de los filtros. */
function filterHref(current: Search, key: keyof Search, value: string): string {
  const next = { ...current };
  if (next[key] === value) delete next[key];
  else next[key] = value;
  const qs = new URLSearchParams(
    Object.entries(next).filter(([, v]) => v) as [string, string][]
  ).toString();
  return qs ? `/dashboard/routine-library?${qs}` : "/dashboard/routine-library";
}

function FilterRow({
  label,
  options,
  current,
  paramKey,
}: {
  label: string;
  options: [string, string][];
  current: Search;
  paramKey: keyof Search;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, text]) => {
          const active = current[paramKey] === value;
          return (
            <Link
              key={value}
              href={filterHref(current, paramKey, value)}
              scroll={false}
              aria-pressed={active}
              className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold transition-colors ${
                active
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
              }`}
            >
              {text}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default async function RoutineLibraryPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, trainer_id")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");

  // El entrenador tiene su propia biblioteca, con sus rutinas.
  if (profile.role === "trainer") redirect("/dashboard/routines");

  const independiente = !profile.trainer_id;

  // La policy templates_official_read ya limita a is_official AND is_published:
  // los filtros de acá son para el usuario, no para la seguridad.
  let query = supabase
    .from("session_templates")
    .select("id, name, description, goal, level, days_per_week, duration_minutes, default_weeks, equipment")
    .eq("is_official", true)
    .eq("is_published", true);

  if (searchParams.goal) query = query.eq("goal", searchParams.goal);
  if (searchParams.level) query = query.eq("level", searchParams.level);
  if (searchParams.days) {
    const n = parseInt(searchParams.days, 10);
    if (!isNaN(n)) query = query.eq("days_per_week", n);
  }
  // `contains` sobre el text[] usa el índice GIN de equipment_tags en la
  // biblioteca de ejercicios; acá es un array chico, así que alcanza y sobra.
  if (searchParams.equip) query = query.contains("equipment", [searchParams.equip]);

  const { data: routines } = await query
    .order("level")
    .order("days_per_week")
    .order("name");

  const hayFiltros = Boolean(
    searchParams.goal || searchParams.level || searchParams.days || searchParams.equip
  );
  const today = todayAR();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-ink">Biblioteca de rutinas</h1>
        <p className="text-sm text-ink-muted">
          {independiente
            ? "Elegí una y se carga sola en tu calendario."
            : "Mirá lo que hay. Tu rutina te la arma tu entrenador."}
        </p>
      </header>

      <Card padding="md" className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-ink">
          <Filter className="h-4 w-4" aria-hidden />
          <span className="text-sm font-bold">Filtros</span>
          {hayFiltros && (
            <Link
              href="/dashboard/routine-library"
              scroll={false}
              className="ml-auto text-xs font-semibold text-accent hover:underline"
            >
              Limpiar
            </Link>
          )}
        </div>
        <FilterRow label="Objetivo" options={GOALS} current={searchParams} paramKey="goal" />
        <FilterRow label="Nivel" options={LEVELS} current={searchParams} paramKey="level" />
        <FilterRow
          label="Días por semana"
          options={DAY_OPTIONS.map(d => [d, d] as [string, string])}
          current={searchParams}
          paramKey="days"
        />
        <FilterRow label="Equipamiento" options={EQUIPMENT} current={searchParams} paramKey="equip" />
      </Card>

      {!routines || routines.length === 0 ? (
        <EmptyState
          illustration="sessions"
          title={hayFiltros ? "Nada con esos filtros" : "Todavía no hay rutinas publicadas"}
          description={
            hayFiltros
              ? "Probá aflojando alguno: el equipamiento suele ser el que más recorta."
              : "Estamos armando la biblioteca. Volvé en unos días."
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {routines.map(r => (
            <li key={r.id}>
              <Card padding="md" className="flex h-full flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="text-base font-bold text-ink">{r.name}</h2>
                  <p className="text-sm leading-relaxed text-ink-muted">{r.description}</p>
                </div>

                <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <div className="flex items-center gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5" aria-hidden />
                    <dt className="sr-only">Objetivo</dt>
                    <dd>{GOAL_LABEL[r.goal ?? ""] ?? r.goal}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                    <dt className="sr-only">Días por semana</dt>
                    <dd className="tabular-nums">{r.days_per_week} días</dd>
                  </div>
                  {r.duration_minutes && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden />
                      <dt className="sr-only">Duración</dt>
                      <dd className="tabular-nums">{r.duration_minutes} min</dd>
                    </div>
                  )}
                </dl>

                <span className="inline-flex w-fit rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  {LEVEL_LABEL[r.level ?? ""] ?? r.level}
                </span>

                {independiente && (
                  <div className="mt-auto pt-1">
                    <AssignRoutineSheet
                      templateId={r.id}
                      templateName={r.name}
                      daysPerWeek={r.days_per_week ?? 3}
                      defaultWeeks={r.default_weeks ?? 8}
                      today={today}
                    />
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
