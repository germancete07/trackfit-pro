"use client";

import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center rounded-xl font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]",
          {
            primary: "bg-accent-fill text-white hover:bg-accent-fill-hover",
            secondary: "bg-accent/10 text-accent border border-accent/25 hover:bg-accent/20",
            ghost: "text-ink-muted hover:text-ink hover:bg-ink/5",
            danger: "bg-red-600 text-white hover:bg-red-700",
          }[variant],
          {
            // área táctil de 44px en pantallas táctiles, compacto con mouse
            sm: "px-3 py-1.5 text-sm gap-1.5 [@media(pointer:coarse)]:min-h-11",
            md: "px-4 py-2.5 min-h-11 text-sm gap-2",
            lg: "px-6 py-3 min-h-12 text-base gap-2",
          }[size],
          className
        )}
        {...props}
      >
        {loading && (
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button };
