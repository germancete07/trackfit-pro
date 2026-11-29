"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useState } from "react";
import { formatNumber, type ExerciseTrend } from "@/lib/metrics";
import { cn } from "@/lib/utils";

const SUFFIX = { weight: " kg", reps: "", time: "″" } as const;

export function LoadProgressTable({ trends, weeks }: { trends: ExerciseTrend[]; weeks: string[] }) {
  const [muscle, setMuscle] = useState("");
  const muscles = Array.from(new Set(trends.map(t => t.muscleGroup).filter((m): m is string => !!m))).sort();
  const rows = trends.filter(t => !muscle || t.muscleGroup === muscle);

  return (
    <div className="flex flex-col gap-3">
      {muscles.length > 1 && (
        <select
          aria-label="Filtrar por músculo"
          value={muscle}
          onChange={e => setMuscle(e.target.value)}
          className="h-11 self-start rounded-xl border border-line bg-surface px-3 text-sm text-ink"
        >
          <option value="">Todos los músculos</option>
          {muscles.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      )}

      <div className="-mx-4 overflow-x-auto px-4">
        <table className="min-w-full border-separate border-spacing-0 text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-ink-muted">
              <th scope="col" className="sticky left-0 z-10 min-w-32 border-b border-line bg-surface py-2 pr-3 text-left font-medium">Ejercicio</th>
              {weeks.map(w => {
                const [, m, d] = w.split("-");
                return <th key={w} scope="col" className="whitespace-nowrap border-b border-line px-2 py-2 text-right font-medium">{Number(d)}/{Number(m)}</th>;
              })}
              <th scope="col" className="border-b border-line py-2 pl-2 text-right font-medium">Cambio</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(t => {
              const inRange = t.points.filter(p => weeks.includes(p.week));
              const diff = inRange.length > 1 ? inRange[inRange.length - 1].value - inRange[0].value : 0;
              const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
              return (
                <tr key={t.name}>
                  <th scope="row" className="sticky left-0 z-10 max-w-32 truncate border-b border-line bg-surface py-3 pr-3 text-left font-medium text-ink" title={t.name}>
                    {t.name}
                  </th>
                  {weeks.map(w => {
                    const p = t.points.find(x => x.week === w);
                    return (
                      <td key={w} className="whitespace-nowrap border-b border-line px-2 py-3 text-right text-ink">
                        {p ? `${formatNumber(p.value)}${SUFFIX[t.kind]}` : <span className="text-ink-muted">–</span>}
                      </td>
                    );
                  })}
                  <td className="border-b border-line py-3 pl-2">
                    <Icon
                      className={cn("ml-auto h-4 w-4", diff > 0 ? "text-success" : diff < 0 ? "text-danger" : "text-ink-muted")}
                      aria-label={diff > 0 ? "Subió" : diff < 0 ? "Bajó" : "Sin cambios"}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
