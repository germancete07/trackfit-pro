"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/shared/ToastProvider";
import { selfAssignRoutineAction } from "./actions";

/** Lunes primero, que es como arranca la semana en el calendario de la app. */
const WEEKDAYS: [number, string][] = [
  [1, "L"], [2, "M"], [3, "X"], [4, "J"], [5, "V"], [6, "S"], [0, "D"],
];

export function AssignRoutineSheet({
  templateId,
  templateName,
  daysPerWeek,
  defaultWeeks,
  today,
}: {
  templateId: string;
  templateName: string;
  daysPerWeek: number;
  defaultWeeks: number;
  /** Hoy en hora argentina, calculado en el servidor. */
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<number[]>(() =>
    // Arranca con una propuesta razonable: lunes, miércoles, viernes… según
    // cuántos días pide la rutina.
    [1, 3, 5, 2, 4, 6, 0].slice(0, daysPerWeek).sort((a, b) => (a || 7) - (b || 7))
  );
  const [startDate, setStartDate] = useState(today);
  const [weeks, setWeeks] = useState(String(defaultWeeks || 8));
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();
  const router = useRouter();

  const weeksNum = parseInt(weeks, 10);
  const faltan = daysPerWeek - days.length;

  function toggleDay(d: number) {
    setDays(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d].sort((a, b) => (a || 7) - (b || 7))
    );
  }

  function submit() {
    startTransition(async () => {
      const result = await selfAssignRoutineAction({
        templateId,
        startDate,
        trainingDays: days,
        totalWeeks: isNaN(weeksNum) ? 8 : weeksNum,
      });
      if ("error" in result) {
        showToast(result.error, "error");
        return;
      }
      setOpen(false);
      showToast(`Listo: ${result.sessions} sesiones en tu calendario.`, "success");
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Usar esta rutina
      </Button>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={templateName}
        footer={
          <Button className="w-full" loading={isPending} onClick={submit} disabled={days.length === 0}>
            Empezar esta rutina
          </Button>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
              Días de entrenamiento
            </p>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map(([value, label]) => (
                <Chip
                  key={value}
                  selected={days.includes(value)}
                  onClick={() => toggleDay(value)}
                  className="w-11 justify-center px-0"
                  aria-label={`Día ${label}`}
                >
                  {label}
                </Chip>
              ))}
            </div>
            <p className="text-xs text-ink-muted">
              {faltan > 0
                ? `La rutina es de ${daysPerWeek} días: te faltan ${faltan}.`
                : faltan < 0
                  ? `Elegiste ${days.length} días y la rutina tiene ${daysPerWeek}: se van a repetir.`
                  : `${daysPerWeek} días, como pide la rutina.`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-ink-muted">Inicio</span>
              <input
                type="date"
                value={startDate}
                min={today}
                onChange={e => setStartDate(e.target.value)}
                className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm tabular-nums text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-ink-muted">Semanas</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={52}
                value={weeks}
                onChange={e => setWeeks(e.target.value)}
                className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm tabular-nums text-ink"
              />
            </label>
          </div>

          <p className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
            Si ya tenés una rutina activa, se cancela y sus sesiones futuras también.
            Lo que ya entrenaste queda guardado.
          </p>
        </div>
      </Sheet>
    </>
  );
}
