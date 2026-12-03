"use server";

import { createClient } from "@/lib/supabase/server";
import type { TrainingGoal, TrainingLevel } from "@/lib/types";

export interface PerfilFitness {
  goal: TrainingGoal;
  level: TrainingLevel;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: string[];
}

const GOALS: TrainingGoal[] = ["salud", "descenso_peso", "recomposicion", "hipertrofia", "fuerza", "resistencia", "potencia"];
const LEVELS: TrainingLevel[] = ["beginner", "intermediate", "advanced"];
/** Mismos tags que normalize_equipment (v41). */
const EQUIPO = ["peso_corporal", "mancuernas", "barra", "maquina", "polea", "banco", "banda", "kettlebell", "barra_fija", "cajon", "cardio"];

/**
 * Guarda el perfil del onboarding. Lo escribe el usuario sobre su propia fila:
 * ninguna de estas columnas está en la lista protegida del guard (v39/v45),
 * así que no hace falta el cliente admin.
 *
 * Se valida todo de nuevo acá: lo que llega del navegador no se cree.
 */
export async function saveFitnessProfileAction(
  p: PerfilFitness
): Promise<{ error: string } | { ok: true }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  if (!GOALS.includes(p.goal)) return { error: "Objetivo inválido." };
  if (!LEVELS.includes(p.level)) return { error: "Nivel inválido." };
  if (!Number.isInteger(p.daysPerWeek) || p.daysPerWeek < 1 || p.daysPerWeek > 7) {
    return { error: "Los días por semana tienen que estar entre 1 y 7." };
  }
  if (!Number.isInteger(p.sessionMinutes) || p.sessionMinutes < 10 || p.sessionMinutes > 180) {
    return { error: "La duración tiene que estar entre 10 y 180 minutos." };
  }
  const equipment = Array.from(new Set(p.equipment)).filter(e => EQUIPO.includes(e));

  const { error } = await supabase
    .from("profiles")
    .update({
      fitness_goal: p.goal,
      experience_level: p.level,
      training_days_per_week: p.daysPerWeek,
      session_minutes: p.sessionMinutes,
      available_equipment: equipment,
      fitness_onboarded_at: new Date().toISOString(),
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (error) {
    console.error("[onboarding] no se guardó el perfil:", error.message);
    return { error: "No pudimos guardar tus datos. Probá de nuevo." };
  }

  // Ojo: NADA de revalidatePath acá. Esto corre desde el wizard, que vive en
  // /dashboard/onboarding/fitness; revalidar refresca la ruta actual y su guard
  // ("si ya onboardeó, redirect a /dashboard") se cumple recién guardado, así
  // que expulsa antes de que se vea la recomendación. El refresco lo hace el
  // cliente al salir, que es cuando el dashboard tiene que verse nuevo.
  return { ok: true };
}
