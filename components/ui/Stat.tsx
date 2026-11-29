import { cn } from "@/lib/utils";

interface StatProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: React.ReactNode;
  className?: string;
}

/** Métrica: siempre en cifras tabulares para que no baile al actualizarse. */
export function Stat({ label, value, unit, hint, className }: StatProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="truncate text-xs font-medium text-ink-muted">{label}</span>
      <span className="text-2xl font-bold tabular-nums leading-none text-ink">
        {value}
        {unit && <span className="ml-1 text-sm font-semibold text-ink-muted">{unit}</span>}
      </span>
      {hint && <span className="text-xs tabular-nums text-ink-muted">{hint}</span>}
    </div>
  );
}
