"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Filtro o elección conmutable. */
export function Chip({ className, selected = false, type = "button", children, ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-sm font-semibold transition-colors",
        selected
          ? "border-accent bg-accent/15 text-accent"
          : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
