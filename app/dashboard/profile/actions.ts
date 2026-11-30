"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateProfileAction(data: {
  full_name: string;
  birth_date: string | null;
  training_goal: string | null;
  physical_limitations: string | null;
  sex?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  experience_level?: string | null;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("profiles")
    // Campos explícitos: los argumentos de una Server Action los controla el cliente
    .update({
      full_name: data.full_name,
      birth_date: data.birth_date,
      training_goal: data.training_goal,
      physical_limitations: data.physical_limitations,
      ...(data.sex !== undefined && { sex: data.sex }),
      ...(data.weight_kg !== undefined && { weight_kg: data.weight_kg }),
      ...(data.height_cm !== undefined && { height_cm: data.height_cm }),
      ...(data.experience_level !== undefined && { experience_level: data.experience_level }),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  return { success: true };
}

export async function changePasswordAction(newPassword: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };
  if (!newPassword || newPassword.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };
  return { success: true };
}

export async function updatePreferredTrainingDaysAction(days: number[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };
  const { error } = await supabase
    .from("profiles")
    .update({ preferred_training_days: days })
    .eq("id", user.id);
  if (error) return { error: error.message };
  return { success: true };
}

export async function updateReminderAction(reminderHour: number | null) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };
  const { error } = await supabase
    .from("profiles")
    .update({ reminder_hour: reminderHour })
    .eq("id", user.id);
  if (error) return { error: error.message };
  return { success: true };
}
