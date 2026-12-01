"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { AtSign, LifeBuoy, MessageCircle } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { hasCoachContact, instagramUrl, reportMessage, whatsappUrl } from "@/lib/coach";

/**
 * "Reportar un problema". Arma un mensaje con la pantalla y el dispositivo, que
 * es lo que hace falta para reproducir una falla.
 *
 * El mensaje se abre en WhatsApp o Instagram y lo envía el usuario: la app no
 * manda nada por su cuenta, así que puede leer y editar antes de mandarlo.
 */
export function ReportProblem() {
  const [open, setOpen] = useState(false);
  const [detalle, setDetalle] = useState("");
  const pathname = usePathname();

  if (!hasCoachContact) return null;

  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const mensaje = reportMessage(pathname ?? "desconocida", detalle, ua);
  const wa = whatsappUrl(mensaje);
  const ig = instagramUrl();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <LifeBuoy className="h-4 w-4 flex-shrink-0" aria-hidden />
        Reportar un problema
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Reportar un problema">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wide text-ink-muted">
              ¿Qué pasó?
            </span>
            <Textarea
              value={detalle}
              onChange={e => setDetalle(e.target.value)}
              rows={4}
              placeholder="Contame qué estabas haciendo y qué viste."
            />
          </label>

          <p className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
            Se agregan la pantalla y el navegador para poder reproducirlo. Vas a poder leer y editar
            el mensaje antes de enviarlo.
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
                Enviar por WhatsApp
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
                Escribir por Instagram
              </a>
            )}
          </div>
        </div>
      </Sheet>
    </>
  );
}
