"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/shared/ToastProvider";
import { saveFitnessProfileAction } from "@/app/dashboard/onboarding/fitness-actions";
import { selfAssignRoutineAction } from "@/app/dashboard/routine-library/actions";
import { GOAL_LABEL, type TrainingGoal, type TrainingLevel } from "@/lib/types";

const GOALS = Object.entries(GOAL_LABEL) as [TrainingGoal, string][];

const LEVELS: [TrainingLevel, string, string][] = [
  ["beginner", "Principiante", "Arrancás o volvés después de un parate"],
  ["intermediate", "Intermedio", "Entrenás hace más de un año, sin parar"],
  ["advanced", "Avanzado", "Varios años, conocés tus cargas"],
];

const EQUIPO: [string, string][] = [
  ["peso_corporal", "Peso corporal"], ["mancuernas", "Mancuernas"], ["barra", "Barra"],
  ["maquina", "Máquinas"], ["polea", "Poleas"], ["banco", "Banco"], ["banda", "Bandas"],
  ["kettlebell", "Kettlebell"], ["barra_fija", "Barra fija"], ["cajon", "Cajón"], ["cardio", "Cardio"],
];

const MINUTOS = [30, 45, 60, 75, 90];

/** Lunes primero. Propuesta inicial según cuántos días elija. */
const REPARTO: Record<number, number[]> = {
  1: [3], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 0],
};

type Reco = {
  templateId: string; slug: string; name: string;
  daysPerWeek: number | null; durationMinutes: number | null;
  porque: string; faltaEquipo: string[];
};

export function FitnessOnboarding({ firstName }: { firstName: string }) {
  const [paso, setPaso] = useState(0);
  const [goal, setGoal] = useState<TrainingGoal | null>(null);
  const [level, setLevel] = useState<TrainingLevel | null>(null);
  const [dias, setDias] = useState(3);
  const [minutos, setMinutos] = useState(60);
  const [equipo, setEquipo] = useState<string[]>([]);
  const [recos, setRecos] = useState<Reco[] | null>(null);
  const [porIA, setPorIA] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();
  const router = useRouter();

  const total = 4;

  function terminar() {
    startTransition(async () => {
      const guardado = await saveFitnessProfileAction({
        goal: goal!, level: level!, daysPerWeek: dias, sessionMinutes: minutos, equipment: equipo,
      });
      if ("error" in guardado) { showToast(guardado.error, "error"); return; }

      // La recomendación no bloquea: el perfil ya quedó guardado. Si el
      // endpoint falla, se sigue a la biblioteca a elegir a mano.
      try {
        const res = await fetch("/api/ai/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ goal, level, daysPerWeek: dias, sessionMinutes: minutos, equipment: equipo }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setRecos(data.recomendaciones ?? []);
        setPorIA(data.source === "ai");
      } catch {
        setRecos([]);
      }
      setPaso(total);
    });
  }

  function empezar(r: Reco) {
    startTransition(async () => {
      const result = await selfAssignRoutineAction({
        templateId: r.templateId,
        startDate: new Date().toISOString().slice(0, 10),
        trainingDays: REPARTO[r.daysPerWeek ?? dias] ?? REPARTO[3],
        totalWeeks: 8,
      });
      if ("error" in result) { showToast(result.error, "error"); return; }
      showToast(`Listo: ${result.sessions} sesiones en tu calendario.`, "success");
      router.push("/dashboard");
      router.refresh();
    });
  }

  const puedeSeguir = [goal !== null, level !== null, true, true][paso] ?? true;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6">
      {paso < total && (
        <>
          <div className="flex items-center gap-2" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i <= paso ? "bg-accent" : "bg-surface-2"}`} />
            ))}
          </div>
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            Paso <span className="tabular-nums">{paso + 1}</span> de{" "}
            <span className="tabular-nums">{total}</span>
          </p>
        </>
      )}

      {paso === 0 && (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-ink">
            Hola{firstName && `, ${firstName}`}. ¿Qué buscás?
          </h1>
          <div className="flex flex-wrap gap-2">
            {GOALS.map(([v, label]) => (
              <Chip key={v} selected={goal === v} onClick={() => setGoal(v)}>{label}</Chip>
            ))}
          </div>
        </section>
      )}

      {paso === 1 && (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-ink">¿Cuánta experiencia tenés?</h1>
          <div className="flex flex-col gap-2">
            {LEVELS.map(([v, label, desc]) => (
              <button
                key={v}
                type="button"
                onClick={() => setLevel(v)}
                aria-pressed={level === v}
                className={`min-h-12 rounded-xl border px-4 py-3 text-left transition-colors ${
                  level === v ? "border-accent bg-accent/15" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <span className="block font-semibold text-ink">{label}</span>
                <span className="block text-sm text-ink-muted">{desc}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {paso === 2 && (
        <section className="flex flex-col gap-5">
          <h1 className="text-2xl font-bold text-ink">¿Cuánto podés entrenar?</h1>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Días por semana</p>
            <div className="flex flex-wrap gap-2">
              {[2, 3, 4, 5, 6].map(n => (
                <Chip key={n} selected={dias === n} onClick={() => setDias(n)} className="w-12 justify-center px-0">
                  <span className="tabular-nums">{n}</span>
                </Chip>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Minutos por sesión</p>
            <div className="flex flex-wrap gap-2">
              {MINUTOS.map(n => (
                <Chip key={n} selected={minutos === n} onClick={() => setMinutos(n)}>
                  <span className="tabular-nums">{n}</span>
                </Chip>
              ))}
            </div>
          </div>
        </section>
      )}

      {paso === 3 && (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-ink">¿Con qué contás?</h1>
          <p className="text-sm text-ink-muted">Marcá todo lo que tengas a mano. Podés no marcar nada.</p>
          <div className="flex flex-wrap gap-2">
            {EQUIPO.map(([v, label]) => (
              <Chip
                key={v}
                selected={equipo.includes(v)}
                onClick={() => setEquipo(p => p.includes(v) ? p.filter(x => x !== v) : [...p, v])}
              >
                {label}
              </Chip>
            ))}
          </div>
        </section>
      )}

      {paso === total && recos && (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-ink">
            {recos.length > 0 ? "Esto te puede servir" : "Listo"}
          </h1>

          {recos.length === 0 ? (
            <Card padding="md" className="flex flex-col gap-3">
              <p className="text-sm text-ink-muted">
                Guardamos tus datos, pero todavía no hay rutinas publicadas que encajen.
                Mirá la biblioteca y elegí la que más te guste.
              </p>
              <Button onClick={() => { router.push("/dashboard/routine-library"); router.refresh(); }}>Ver la biblioteca</Button>
            </Card>
          ) : (
            <>
              {recos.map(r => (
                <Card key={r.templateId} padding="md" className="flex flex-col gap-3">
                  <div>
                    <h2 className="text-base font-bold text-ink">{r.name}</h2>
                    <p className="text-xs tabular-nums text-ink-muted">
                      {r.daysPerWeek} días · {r.durationMinutes} min
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-muted">{r.porque}</p>
                  {r.faltaEquipo.length > 0 && (
                    <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-ink">
                      <TriangleAlert className="h-4 w-4 flex-shrink-0 text-warning" aria-hidden />
                      Usa equipamiento que no marcaste: {r.faltaEquipo.join(", ")}.
                    </p>
                  )}
                  <Button loading={isPending} onClick={() => empezar(r)}>Empezar esta rutina</Button>
                </Card>
              ))}
              <button
                type="button"
                onClick={() => { router.push("/dashboard/routine-library"); router.refresh(); }}
                className="min-h-11 text-sm font-semibold text-accent hover:underline"
              >
                Prefiero elegir yo
              </button>
            </>
          )}

          {porIA && (
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Los textos los redactó un asistente. Las rutinas las armó tu entrenador.
            </p>
          )}
        </section>
      )}

      {paso < total && (
        <div className="flex items-center gap-2 pt-2">
          {paso > 0 && (
            <Button variant="ghost" onClick={() => setPaso(p => p - 1)} disabled={isPending}>
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
              Atrás
            </Button>
          )}
          <Button
            className="flex-1"
            disabled={!puedeSeguir}
            loading={isPending}
            onClick={() => (paso === total - 1 ? terminar() : setPaso(p => p + 1))}
          >
            {paso === total - 1 ? "Ver mi recomendación" : "Seguir"}
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
