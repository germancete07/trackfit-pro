"use server";
import { createClient } from "@/lib/supabase/server";
import { inviteStudentAction as inviteStudent } from "@/app/dashboard/students/actions";
import { revalidatePath } from "next/cache";

export async function updateSpaceNameAction(spaceName: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("profiles")
    .update({ space_name: spaceName.trim() || null })
    .eq("id", user.id);

  if (error) return { error: "Error al guardar" };
  revalidatePath("/dashboard", "layout");
  return { success: true };
}

export async function inviteStudentAction(email: string, fullName: string) {
  const formData = new FormData();
  formData.set("email", email);
  formData.set("fullName", fullName);

  const result = await inviteStudent(formData);
  if (result?.error?.startsWith("PLAN_LIMIT:")) {
    return { error: "Llegaste al límite de alumnos de tu plan. Mejorá tu plan para invitar más." };
  }
  return result;
}
