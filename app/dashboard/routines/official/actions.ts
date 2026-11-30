"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type PublishResult = { error: string } | { ok: true; published: boolean };

/**
 * Publica o despublica una rutina oficial.
 *
 * Va por el cliente admin a propósito: no existe ninguna policy que deje
 * escribir rutinas oficiales, y es así de diseño (v41). La autorización la hace
 * esta acción, no la base, así que los tres chequeos de abajo son la única
 * barrera y no se pueden saltear.
 */
export async function setOfficialPublishedAction(
  templateId: string,
  published: boolean
): Promise<PublishResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const admin = createAdminClient();

  // 1. Admin de verdad: sólo `is_admin`, que es columna protegida por el guard
  //    desde v39 y nadie puede darse a sí mismo desde el navegador.
  const { data: profile } = await admin
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_admin) return { error: "No autorizado" };

  // 2. La rutina es oficial. Nunca se confía en el id que manda el cliente:
  //    se relee del servidor para no publicar la rutina privada de otro.
  const { data: target } = await admin
    .from("session_templates")
    .select("is_official, slug, goal, level, days_per_week")
    .eq("id", templateId)
    .single();

  if (!target?.is_official) {
    return { error: "Esa rutina no es oficial." };
  }

  // 3. Antes de publicar, que esté completa. Despublicar nunca se bloquea:
  //    si algo salió mal, bajarla tiene que ser siempre posible.
  if (published) {
    const faltantes: string[] = [];
    if (!target.slug) faltantes.push("slug");
    if (!target.goal) faltantes.push("objetivo");
    if (!target.level) faltantes.push("nivel");
    if (!target.days_per_week) faltantes.push("días por semana");
    if (faltantes.length > 0) {
      return { error: `Le falta ${faltantes.join(", ")} antes de poder publicarse.` };
    }

    const [{ count: dias }, { count: ejercicios }] = await Promise.all([
      admin.from("routine_days").select("id", { count: "exact", head: true }).eq("template_id", templateId),
      admin.from("template_exercises").select("id", { count: "exact", head: true }).eq("template_id", templateId),
    ]);

    if (!dias || dias !== target.days_per_week) {
      return { error: `Declara ${target.days_per_week} días pero tiene ${dias ?? 0} cargados.` };
    }
    if (!ejercicios) {
      return { error: "No tiene ejercicios cargados." };
    }
  }

  const { error, count } = await admin
    .from("session_templates")
    .update({ is_published: published }, { count: "exact" })
    .eq("id", templateId)
    .eq("is_official", true);

  if (error) return { error: error.message };
  if (!count) return { error: "No se pudo actualizar (0 filas afectadas)." };

  revalidatePath("/dashboard/routines/official");
  revalidatePath("/dashboard/routine-library");
  return { ok: true, published };
}
