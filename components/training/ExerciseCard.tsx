"use client";

import { Check, ChevronDown, Play, Trophy } from "lucide-react";
import { useId, useState } from "react";
import { formatMark } from "@/lib/metrics";
import {
  checkSet, isExerciseDone, suggestedWeight, targetAmounts,
  type ExerciseState, type PreviousMark, type SetState, type TrainingExercise,
} from "@/lib/trainingLog";
import { cn } from "@/lib/utils";
import { SET_GRID, SetRow } from "./SetRow";

const RPE_VALUES = [5, 6, 7, 8, 9, 10];

interface Props {
  exercise: TrainingExercise;
  label: string;
  /** Color del grupo si es superserie o circuito */
  groupColor?: string;
  state: ExerciseState;
  previous: PreviousMark | undefined;
  isDeload: boolean;
  isRecord: boolean;
  expanded: boolean;
  hasVideo: boolean;
  noteLabel: string;
  onToggleExpand: () => void;
  onOpenVideo: () => void;
  onSetChange: (index: number, patch: Partial<SetState>) => void;
  onSetChecked: (index: number, set: SetState) => void;
  onRpe: (rpe: number | null) => void;
  onInvalid: (message: string) => void;
}

export function ExerciseCard({
  exercise: ex, label, groupColor, state, previous, isDeload, isRecord, expanded, hasVideo, noteLabel,
  onToggleExpand, onOpenVideo, onSetChange, onSetChecked, onRpe, onInvalid,
}: Props) {
  const panelId = useId();
  const [invalid, setInvalid] = useState<{ index: number; field: "weight" | "amount" } | null>(null);
  const isTime = ex.measure_type === "time";
  const done = isExerciseDone(state);
  const checkedCount = state.sets.filter(s => s.checked).length;
  const targets = targetAmounts(ex);

  function toggle(index: number) {
    const set = state.sets[index];
    if (set.checked) {
      onSetChecked(index, { ...set, checked: false });
      return;
    }
    const result = checkSet(ex, state, index, previous, isDeload);
    if (!result.ok) {
      setInvalid({ index, field: result.field });
      onInvalid(result.message);
      return;
    }
    setInvalid(null);
    try { navigator.vibrate?.(15); } catch {}
    onSetChecked(index, result.set);
  }

  function copySource(index: number): Partial<SetState> | null {
    if (index > 0) {
      const above = state.sets[index - 1];
      return { weight: above.weight, amount: above.amount };
    }
    const prev = previous?.sets[0];
    if (!prev) return null;
    return {
      weight: prev.weight ? String(prev.weight).replace(".", ",") : "",
      amount: String(prev.reps ?? prev.seconds ?? state.sets[0].amount),
    };
  }

  return (
    <section className={cn("rounded-2xl border bg-surface", done ? "border-success/30" : "border-line")}>
      <h3>
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left"
        >
          <span
            className={cn(
              "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border text-sm font-bold tabular-nums",
              done ? "border-success bg-success text-canvas" : "border-line-strong bg-surface-2 text-ink"
            )}
            style={!done && groupColor ? { borderColor: groupColor } : undefined}
          >
            {done ? <Check className="h-5 w-5" strokeWidth={3} aria-label="Completado" /> : label}
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn("block text-base font-semibold leading-tight text-ink", !expanded && "truncate")}>{ex.name}</span>
            <span className="mt-0.5 block truncate text-sm tabular-nums text-ink-muted">
              {checkedCount > 0 ? `${checkedCount} de ${state.sets.length} series` : `${ex.sets} × ${ex.reps}`}
              {previous?.best && ` · Mejor: ${formatMark(previous.best)}`}
            </span>
          </span>
          {isRecord && (
            <span className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-warning/15 px-2 py-1 text-xs font-bold text-warning">
              <Trophy className="h-3.5 w-3.5" aria-hidden /> Récord
            </span>
          )}
          <ChevronDown className={cn("h-5 w-5 flex-shrink-0 text-ink-muted transition-transform", expanded && "rotate-180")} aria-hidden />
        </button>
      </h3>

      {expanded && (
        <div id={panelId} className="flex flex-col gap-4 border-t border-line px-2 pb-4 pt-3">
          {(hasVideo || ex.technical_note) && (
            <div className="flex flex-col gap-3 px-2">
              {ex.technical_note && (
                <p className="text-sm leading-relaxed text-ink-muted">
                  <span className="font-semibold text-ink">{noteLabel}: </span>
                  {ex.technical_note}
                </p>
              )}
              {hasVideo && (
                <button
                  type="button"
                  onClick={onOpenVideo}
                  className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-line bg-surface-2 px-4 text-sm font-semibold text-ink hover:border-line-strong"
                >
                  <Play className="h-4 w-4 text-accent" aria-hidden /> Ver técnica
                </button>
              )}
            </div>
          )}

          <div>
            <div className={cn(SET_GRID, "px-2 pb-1 text-xs font-medium text-ink-muted")} aria-hidden>
              <span className="text-center">Serie</span>
              <span className="px-1">Anterior</span>
              <span className="text-center">kg</span>
              <span className="text-center">{isTime ? "Seg" : "Reps"}</span>
              <span />
            </div>
            <div className="flex flex-col gap-1">
              {state.sets.map((set, i) => {
                const source = set.checked ? null : copySource(i);
                return (
                  <SetRow
                    key={i}
                    index={i}
                    set={set}
                    isTime={isTime}
                    target={targets[i]}
                    previous={previous?.sets[i]}
                    suggested={suggestedWeight(state, i, previous, isDeload)}
                    invalidField={invalid?.index === i ? invalid.field : null}
                    onCopy={source ? () => onSetChange(i, source) : null}
                    onChange={patch => {
                      if (invalid?.index === i) setInvalid(null);
                      onSetChange(i, patch);
                    }}
                    onToggle={() => toggle(i)}
                  />
                );
              })}
            </div>
            <p className="px-2 pt-2 text-xs text-ink-muted">Dejá el peso vacío si usás solo tu peso corporal. Si hay un sugerido, poné 0.</p>
          </div>

          <fieldset className="px-2">
            <legend className="mb-2 text-sm font-medium text-ink">
              Esfuerzo (RPE) <span className="font-normal text-ink-muted">opcional</span>
            </legend>
            <div className="grid grid-cols-6 gap-1.5">
              {RPE_VALUES.map(n => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={state.rpe === n}
                  onClick={() => onRpe(state.rpe === n ? null : n)}
                  className={cn(
                    "h-11 rounded-lg border text-sm font-bold tabular-nums transition-colors",
                    state.rpe === n ? "border-accent bg-accent-fill text-white" : "border-line text-ink-muted hover:border-line-strong hover:text-ink"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </section>
  );
}
