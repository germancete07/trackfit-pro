"use client";

import { Check, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ui/IconButton";
import { useTimer } from "./TimerContext";

function format(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Barra de descanso, fija abajo y al alcance del pulgar. */
export function TimerWidget() {
  const { timer, adjust, pause, resume, dismiss } = useTimer();
  if (!timer) return null;

  const progress = timer.duration > 0 ? timer.remaining / timer.duration : 0;

  return (
    <div className="rest-timer fixed inset-x-3 z-[45] mx-auto max-w-md md:left-auto md:right-6 md:w-96">
      <div
        className={cn(
          "overflow-hidden rounded-2xl border bg-surface-2 shadow-lg shadow-black/20",
          timer.done ? "border-success" : "border-line-strong"
        )}
      >
        <div className="flex items-center gap-1 py-1 pl-4 pr-1">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-ink-muted">{timer.done ? "Descanso terminado" : "Descanso"}</p>
            {timer.done ? (
              <p role="status" className="flex items-center gap-1.5 text-base font-bold text-success">
                <Check className="h-4 w-4" aria-hidden /> A la próxima serie
              </p>
            ) : (
              <p role="timer" className="text-xl font-bold tabular-nums leading-tight text-ink">
                {format(timer.remaining)}
              </p>
            )}
          </div>
          {!timer.done && (
            <>
              <button type="button" onClick={() => adjust(-15)} aria-label="Restar 15 segundos"
                className="h-11 min-w-11 rounded-xl px-2 text-sm font-semibold tabular-nums text-ink-muted hover:bg-ink/5 hover:text-ink">
                −15
              </button>
              <button type="button" onClick={() => adjust(15)} aria-label="Sumar 15 segundos"
                className="h-11 min-w-11 rounded-xl px-2 text-sm font-semibold tabular-nums text-ink-muted hover:bg-ink/5 hover:text-ink">
                +15
              </button>
              <IconButton label={timer.running ? "Pausar descanso" : "Reanudar descanso"} onClick={timer.running ? pause : resume}>
                {timer.running ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
              </IconButton>
            </>
          )}
          <IconButton label={timer.done ? "Cerrar" : "Saltar descanso"} onClick={dismiss}>
            <X className="h-5 w-5" aria-hidden />
          </IconButton>
        </div>
        <div className="h-1 bg-ink/10" aria-hidden>
          <div
            className={cn("h-full origin-left transition-transform duration-300 ease-linear", timer.done ? "bg-success" : "bg-accent")}
            style={{ transform: `scaleX(${timer.done ? 1 : progress})` }}
          />
        </div>
      </div>
    </div>
  );
}
