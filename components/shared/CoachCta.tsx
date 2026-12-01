"use client";

import { useState } from "react";
import { AtSign, MessageCircle, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { advisoryMessage, hasCoachContact, instagramUrl, whatsappUrl } from "@/lib/coach";
import type { TrainingGoal } from "@/lib/types";

/**
 * "Entrená con un profe". Sólo para alumnos sin entrenador: a quien ya tiene
 * uno no se le ofrece contratar otro.
 *
 * Si no hay ningún contacto configurado no se renderiza nada, en vez de mostrar
 * un botón que no lleva a ninguna parte.
 */
export function CoachCta({
  fullName,
  goal,
  variant = "card",
}: {
  fullName: string | null;
  goal: TrainingGoal | null;
  variant?: "card" | "inline";
}) {
  const [open, setOpen] = useState(false);
  if (!hasCoachContact) return null;

  const wa = whatsappUrl(advisoryMessage(fullName, goal));
  const ig = instagramUrl();

  return (
    <>
      {variant === "card" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-left transition-colors hover:border-accent"
        >
          <UserRoundPlus className="h-5 w-5 flex-shrink-0 text-accent" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink">Entrená con un profe</span>
            <span className="block text-sm text-ink-muted">Pedí un plan hecho para vos</span>
          </span>
        </button>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          <UserRoundPlus className="mr-1.5 h-4 w-4" aria-hidden />
          Pedir asesoramiento
        </Button>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Entrená con un profe">
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-ink-muted">
            Escribime y armamos un plan para tu objetivo, con seguimiento y correcciones de técnica.
            Te va a llegar un mensaje ya redactado: podés editarlo antes de enviarlo.
          </p>
          <div className="flex flex-col gap-2">
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-fill px-4 font-semibold text-white transition-colors hover:bg-accent-fill-hover"
              >
                <MessageCircle className="h-5 w-5" aria-hidden />
                Hablar por WhatsApp
              </a>
            )}
            {ig && (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line px-4 font-semibold text-ink transition-colors hover:border-line-strong"
              >
                <AtSign className="h-5 w-5" aria-hidden />
                Ver el Instagram
              </a>
            )}
          </div>
        </div>
      </Sheet>
    </>
  );
}
