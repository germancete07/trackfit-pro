"use client";

import { CircleCheckBig, Trophy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Stat } from "@/components/ui/Stat";
import { formatNumber } from "@/lib/metrics";

interface Props {
  sessionName: string;
  exerciseCount: number;
  setCount: number;
  volume: number;
  averageRpe: number | null;
  records: { name: string; mark: string }[];
  onFinish: () => void;
}

export function SessionComplete({ sessionName, exerciseCount, setCount, volume, averageRpe, records, onFinish }: Props) {
  return (
    <Sheet
      open
      onClose={onFinish}
      title="Entrenamiento completado"
      footer={<Button size="lg" className="w-full" onClick={onFinish}>Volver al inicio</Button>}
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <CircleCheckBig className="h-10 w-10 flex-shrink-0 text-success" aria-hidden />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-ink">{sessionName}</p>
            <p className="text-sm text-ink-muted">Quedó registrado en tu progreso.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border border-line bg-surface p-4">
          <Stat label="Ejercicios completos" value={exerciseCount} />
          <Stat label="Series" value={setCount} />
          {volume > 0 && <Stat label="Volumen" value={formatNumber(Math.round(volume))} unit="kg" />}
          {averageRpe !== null && <Stat label="Esfuerzo promedio" value={formatNumber(averageRpe)} unit="RPE" />}
        </div>

        {records.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning">
              <Trophy className="h-4 w-4" aria-hidden />
              {records.length === 1 ? "Nuevo récord" : `${records.length} récords nuevos`}
            </h3>
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
              {records.map(r => (
                <li key={r.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="truncate text-ink">{r.name}</span>
                  <span className="flex-shrink-0 font-bold tabular-nums text-ink">{r.mark}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  );
}
