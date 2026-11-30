"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Obligatorio: es el único texto accesible del botón */
  label: string;
  variant?: "ghost" | "surface" | "accent";
}

/** Botón de ícono con área táctil fija de 44px. */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, label, variant = "ghost", type = "button", children, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl transition-colors disabled:pointer-events-none disabled:opacity-50",
        {
          ghost: "text-ink-muted hover:bg-ink/5 hover:text-ink",
          surface: "border border-line bg-surface-2 text-ink hover:border-line-strong",
          accent: "bg-accent-fill text-white hover:bg-accent-fill-hover",
        }[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
);
IconButton.displayName = "IconButton";

export { IconButton };
