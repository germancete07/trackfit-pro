"use client";

import { Check, Copy } from "lucide-react";
import { formatNumber, formatSet, type PerformedSet } from "@/lib/metrics";
import type { SetState } from "@/lib/trainingLog";
import { cn } from "@/lib/utils";

export const SET_GRID = "grid grid-cols-[1.75rem_minmax(0,1fr)_4.25rem_3.75rem_3rem] items-center gap-2";

interface Props {
  index: number;
  set: SetState;
  isTime: boolean;
  target: number | undefined;
  previous: PerformedSet | undefined;
  suggested: number | null;
  invalidField: "weight" | "amount" | null;
  /** La copia toma la serie de arriba de hoy; en la primera, la marca anterior */
  onCopy: (() => void) | null;
  onChange: (patch: Partial<SetState>) => void;
  onToggle: () => void;
}

export function SetRow({
  index, set, isTime, target, previous, suggested, invalidField, onCopy, onChange, onToggle,
}: Props) {
  const n = index + 1;
  const unit = isTime ? "segundos" : "repeticiones";
  const inputClass = (invalid: boolean) => cn(
    "h-12 w-full min-w-0 rounded-lg border bg-canvas text-center text-base font-bold tabular-nums outline-none transition-colors placeholder:font-medium placeholder:text-ink-muted focus:border-accent",
    set.checked ? "border-success/40 text-success" : "border-line text-ink",
    invalid && "border-danger text-danger"
  );

  return (
    <div className={cn("rounded-xl px-2 py-1 transition-colors", set.checked && "bg-success/10")}>
      <div className={SET_GRID}>
        <span className={cn("text-center text-sm font-bold tabular-nums", set.checked ? "text-success" : "text-ink-muted")}>
          {n}
        </span>

        {/* Marca anterior: tocarla copia */}
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="flex h-12 min-w-0 flex-col justify-center rounded-lg px-1 text-left hover:bg-ink/5"
            aria-label={index === 0 ? `Copiar marca anterior en la serie ${n}` : `Copiar la serie ${index} en la serie ${n}`}
          >
            <PreviousText previous={previous} target={target} isTime={isTime} copyable />
          </button>
        ) : (
          <div className="flex h-12 min-w-0 flex-col justify-center px-1">
            <PreviousText previous={previous} target={target} isTime={isTime} />
          </div>
        )}

        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`Serie ${n}: peso en kilos, vacío para peso corporal`}
          aria-invalid={invalidField === "weight"}
          data-invalid={invalidField === "weight" ? "true" : undefined}
          placeholder={suggested ? formatNumber(suggested) : "–"}
          value={set.weight}
          onFocus={e => e.target.select()}
          onChange={e => onChange({ weight: e.target.value })}
          className={inputClass(invalidField === "weight")}
        />
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Serie ${n}: ${unit}`}
          aria-invalid={invalidField === "amount"}
          data-invalid={invalidField === "amount" ? "true" : undefined}
          value={set.amount}
          onFocus={e => e.target.select()}
          onChange={e => onChange({ amount: e.target.value })}
          className={inputClass(invalidField === "amount")}
        />

        <button
          type="button"
          role="checkbox"
          aria-checked={set.checked}
          aria-label={`Serie ${n} completada`}
          onClick={onToggle}
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-xl border-2 transition-[background-color,border-color,transform] duration-150 active:scale-90",
            set.checked ? "border-success bg-success text-canvas" : "border-line-strong text-ink-muted hover:border-accent"
          )}
        >
          <Check className={cn("h-6 w-6", !set.checked && "opacity-30")} strokeWidth={3} aria-hidden />
        </button>
      </div>
    </div>
  );
}

function PreviousText({ previous, target, isTime, copyable }: {
  previous: PerformedSet | undefined;
  target: number | undefined;
  isTime: boolean;
  copyable?: boolean;
}) {
  return (
    <>
      <span className="flex items-center gap-1 truncate text-sm font-medium tabular-nums text-ink">
        <span className="truncate">{previous ? formatSet(previous) : "–"}</span>
        {copyable && <Copy className="h-3 w-3 flex-shrink-0 text-ink-muted" aria-hidden />}
      </span>
      {target !== undefined && (
        <span className="truncate text-xs tabular-nums text-ink-muted">
          Obj. {target}{isTime ? "″" : ""}
        </span>
      )}
    </>
  );
}
