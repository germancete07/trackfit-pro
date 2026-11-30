"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/shared/ToastProvider";
import { setOfficialPublishedAction } from "./actions";

export function PublishToggle({
  templateId,
  name,
  published,
}: {
  templateId: string;
  name: string;
  published: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const { showToast } = useToast();
  const router = useRouter();

  function run(next: boolean) {
    startTransition(async () => {
      const result = await setOfficialPublishedAction(templateId, next);
      setConfirming(false);
      if ("error" in result) {
        showToast(result.error, "error");
        return;
      }
      showToast(
        next ? `"${name}" ya se ve en la biblioteca.` : `"${name}" dejó de verse.`,
        "success"
      );
      router.refresh();
    });
  }

  if (published) {
    // Despublicar saca la rutina de la vista de todos: vale una confirmación,
    // pero no bloquearla — si algo salió mal hay que poder bajarla rápido.
    return confirming ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-muted">¿Sacarla de la biblioteca?</span>
        <Button size="sm" variant="danger" loading={isPending} onClick={() => run(false)}>
          Sí, despublicar
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={isPending}>
          No
        </Button>
      </div>
    ) : (
      <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>
        <EyeOff className="mr-1.5 h-4 w-4" aria-hidden />
        Despublicar
      </Button>
    );
  }

  return (
    <Button size="sm" loading={isPending} onClick={() => run(true)}>
      <Eye className="mr-1.5 h-4 w-4" aria-hidden />
      Publicar
    </Button>
  );
}
