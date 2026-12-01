import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { createAdminClient, isSupabaseAdminConfigError } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { GOAL_LABEL, type TrainingGoal, type TrainingLevel } from "@/lib/types";
import { PublishToggle } from "./PublishToggle";

export const metadata = { title: "Rutinas oficiales · TrackFit Pro" };

const LEVEL_LABEL: Record<string, string> = {
  beginner: "Principiante",
  intermediate: "Intermedio",
  advanced: "Avanzado",
};

type Template = {
  id: string;
  name: string;
  description: string | null;
  slug: string | null;
  goal: TrainingGoal | null;
  level: TrainingLevel | null;
  days_per_week: number | null;
  duration_minutes: number | null;
  default_weeks: number | null;
  equipment: string[];
  is_published: boolean;
};

export default async function OfficialRoutinesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Se lee con el admin igual que en las acciones: `is_admin` es la única
  // fuente de verdad y la página no debe depender de lo que llegue del cliente.
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (e) {
    if (!isSupabaseAdminConfigError(e)) throw e;
    // Igual que en los Server Actions: un problema de configuración se dice,
    // no se convierte en "Algo salió mal" en el boundary.
    console.error("[rutinas-oficiales] Configuración incompleta:", e.message);
    return (
      <Card padding="md">
        <p className="text-sm text-ink-muted">
          Esta pantalla no está disponible: falta configuración del servidor. Revisá los logs.
        </p>
      </Card>
    );
  }
  const { data: profile } = await admin
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) redirect("/dashboard/routines");

  // Las rutinas oficiales sin publicar no las ve ninguna policy, así que esta
  // página también lee con el admin: es el único lugar donde se revisan.
  const { data: templates } = await admin
    .from("session_templates")
    .select(
      "id, name, description, slug, goal, level, days_per_week, duration_minutes, default_weeks, equipment, is_published"
    )
    .eq("is_official", true)
    .order("goal")
    .order("level");

  const ids = (templates ?? []).map(t => t.id);

  const [{ data: days }, { data: exercises }] = ids.length
    ? await Promise.all([
        admin
          .from("routine_days")
          .select("id, template_id, day_number, name")
          .in("template_id", ids)
          .order("day_number"),
        admin
          .from("template_exercises")
          .select("id, template_id, routine_day_id, name, sets, reps, rest_seconds, sort_order, superset_group, technical_note, library_exercise_id")
          .in("template_id", ids)
          .order("sort_order"),
      ])
    : [{ data: [] }, { data: [] }];

  const list = (templates ?? []) as Template[];
  const publicadas = list.filter(t => t.is_published).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          href="/dashboard/routines"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Mis rutinas
        </Link>
        <h1 className="text-2xl font-bold text-ink">Rutinas oficiales</h1>
        <p className="text-sm text-ink-muted">
          Las que ve cualquiera en la biblioteca pública.{" "}
          <span className="tabular-nums">
            {publicadas} de {list.length}
          </span>{" "}
          publicadas.
        </p>
      </div>

      <Card padding="md" className="flex gap-3">
        <CircleAlert className="h-5 w-5 flex-shrink-0 text-warning" aria-hidden />
        <p className="text-sm leading-relaxed text-ink-muted">
          Publicar una rutina la hace visible para todos los alumnos sin entrenador, que pueden
          asignársela en un clic. Revisá series, repeticiones y descansos antes: tu nombre está
          atrás de esto.
        </p>
      </Card>

      {list.length === 0 ? (
        <Card padding="md">
          <p className="text-sm text-ink-muted">
            No hay rutinas oficiales cargadas. Se cargan con{" "}
            <code className="rounded bg-surface-2 px-1.5 py-0.5 text-xs">
              supabase/seed_official_routines.sql
            </code>
            .
          </p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map(t => {
            const tDays = (days ?? []).filter(d => d.template_id === t.id);
            const tEx = (exercises ?? []).filter(e => e.template_id === t.id);
            const sinFicha = tEx.filter(e => !e.library_exercise_id).length;
            const diasOk = tDays.length === t.days_per_week;

            return (
              <li key={t.id}>
                <Card padding="md" className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-ink">{t.name}</h2>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            t.is_published
                              ? "bg-success/15 text-success"
                              : "bg-surface-2 text-ink-muted"
                          }`}
                        >
                          {t.is_published ? "Publicada" : "Borrador"}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-ink-muted">{t.description}</p>
                      <p className="text-xs tabular-nums text-ink-muted">
                        {(t.goal ? GOAL_LABEL[t.goal] : "—")} · {LEVEL_LABEL[t.level ?? ""] ?? "—"} ·{" "}
                        {t.days_per_week} días · {t.duration_minutes} min · {t.default_weeks} semanas
                      </p>
                      <p className="text-xs text-ink-muted">{t.equipment.join(", ")}</p>
                    </div>
                    <PublishToggle templateId={t.id} name={t.name} published={t.is_published} />
                  </div>

                  {(!diasOk || sinFicha > 0) && (
                    <p className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-ink">
                      {!diasOk && `Declara ${t.days_per_week} días pero tiene ${tDays.length}. `}
                      {sinFicha > 0 &&
                        `${sinFicha} ejercicio${sinFicha === 1 ? "" : "s"} sin ficha de la biblioteca.`}
                    </p>
                  )}

                  <div className="flex flex-col gap-3">
                    {tDays.map(d => (
                      <details key={d.id} className="rounded-xl border border-line bg-surface-2">
                        <summary className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-sm font-semibold text-ink">
                          <span>{d.name}</span>
                          <span className="text-xs tabular-nums font-normal text-ink-muted">
                            {tEx.filter(e => e.routine_day_id === d.id).length} ejercicios
                          </span>
                        </summary>
                        <ol className="flex flex-col gap-1 border-t border-line px-3 py-2.5">
                          {tEx
                            .filter(e => e.routine_day_id === d.id)
                            .map(e => (
                              <li
                                key={e.id}
                                className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"
                              >
                                <span className="min-w-0 text-ink">
                                  {e.superset_group && (
                                    <span className="mr-1.5 font-bold text-accent">{e.superset_group}</span>
                                  )}
                                  {e.name}
                                  {e.technical_note && (
                                    <span className="block text-xs text-ink-muted">{e.technical_note}</span>
                                  )}
                                </span>
                                <span className="tabular-nums text-xs text-ink-muted">
                                  {e.sets}×{e.reps} · {e.rest_seconds}s
                                </span>
                              </li>
                            ))}
                        </ol>
                      </details>
                    ))}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
