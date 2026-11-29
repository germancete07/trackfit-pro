"use server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

interface LibraryExerciseData {
  name: string;
  name_en?: string | null;
  category?: string | null;
  subcategory?: string | null;
  muscle_primary?: string | null;
  muscle_secondary?: string | null;
  equipment?: string | null;
  level?: number;
  youtube_url?: string | null;
  description?: string | null;
}

export async function createLibraryExerciseAction(data: LibraryExerciseData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase.from("exercise_library").insert({
    trainer_id: user.id,
    name: data.name.trim(),
    name_en: data.name_en ?? null,
    category: data.category ?? null,
    subcategory: data.subcategory ?? null,
    muscle_group: data.muscle_primary ?? "otro",
    muscle_primary: data.muscle_primary ?? null,
    muscle_secondary: data.muscle_secondary ?? null,
    equipment: data.equipment ?? null,
    level: data.level ?? 2,
    youtube_url: data.youtube_url ?? null,
    description: data.description ?? null,
    is_global: false,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/library");
  return { success: true };
}

export async function updateLibraryExerciseAction(id: string, data: LibraryExerciseData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase.from("exercise_library").update({
    name: data.name.trim(),
    name_en: data.name_en ?? null,
    category: data.category ?? null,
    subcategory: data.subcategory ?? null,
    muscle_group: data.muscle_primary ?? "otro",
    muscle_primary: data.muscle_primary ?? null,
    muscle_secondary: data.muscle_secondary ?? null,
    equipment: data.equipment ?? null,
    level: data.level ?? 2,
    youtube_url: data.youtube_url ?? null,
    description: data.description ?? null,
  }).eq("id", id).eq("trainer_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/library");
  return { success: true };
}

// Edición de ejercicios GLOBALES (is_global = true, trainer_id = null) — solo para admin.
// Deliberadamente separada de updateLibraryExerciseAction: esa sigue sirviendo únicamente el
// caso trainer-editando-lo-propio, sin ningún camino de admin mezclado, cero riesgo de
// regresión ahí. Sin policy RLS nueva (ver specs/exercise-library-admin-edit.md, Opción B) —
// la autorización vive acá, con createAdminClient() (bypassa RLS), nunca confiando en nada que
// mande el cliente. Tres checks en orden estricto, cortando en el primero que falle.
export async function updateGlobalExerciseAction(id: string, data: LibraryExerciseData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const admin = createAdminClient();

  // Check 1: es admin. Mismo doble-check que requireAdmin() en app/admin/actions.ts —
  // is_admin puede no estar seteado en todas las filas históricas, el email hardcodeado es
  // el fallback ya establecido en el proyecto para el admin único.
  const { data: profile } = await admin
    .from("profiles").select("is_admin, email").eq("id", user.id).single();
  if (!profile?.is_admin && profile?.email !== "gerkann@gmail.com") {
    return { error: "No autorizado" };
  }

  // Check 2: el ejercicio realmente es global. Nunca se confía en que el cliente mande esto
  // correctamente — se relee server-side. Si no es global, el admin debe usar la edición
  // normal (updateLibraryExerciseAction), esta acción no toca ejercicios privados de nadie.
  const { data: target } = await admin
    .from("exercise_library").select("is_global").eq("id", id).single();
  if (!target?.is_global) {
    return { error: "Este ejercicio no es global — usá la edición normal." };
  }

  // Check 3: el UPDATE en sí, con conteo explícito de filas afectadas — nunca asumir éxito
  // solo porque no hubo error (el mismo tipo de falso-positivo silencioso que tiene hoy
  // updateLibraryExerciseAction cuando el filtro no matchea ninguna fila).
  const { error, count } = await admin.from("exercise_library").update({
    name: data.name.trim(),
    name_en: data.name_en ?? null,
    category: data.category ?? null,
    subcategory: data.subcategory ?? null,
    muscle_group: data.muscle_primary ?? "otro",
    muscle_primary: data.muscle_primary ?? null,
    muscle_secondary: data.muscle_secondary ?? null,
    equipment: data.equipment ?? null,
    level: data.level ?? 2,
    youtube_url: data.youtube_url ?? null,
    description: data.description ?? null,
  }, { count: "exact" }).eq("id", id);

  if (error) return { error: error.message };
  if (!count) return { error: "No se pudo actualizar (0 filas afectadas)." };

  revalidatePath("/dashboard/library");
  return { success: true };
}

export async function deleteLibraryExerciseAction(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  await supabase.from("exercise_library").delete().eq("id", id).eq("trainer_id", user.id);
  revalidatePath("/dashboard/library");
  return { success: true };
}
