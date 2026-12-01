"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getEffectiveLimit } from "@/lib/plans";

async function checkStudentLimit(trainerId: string): Promise<{ allowed: boolean; current: number; limit: number; plan: string }> {
  const admin = createAdminClient();

  const [profileRes, countRes] = await Promise.all([
    admin.from("profiles").select("plan, trial_ends_at, plan_expires_at").eq("id", trainerId).single(),
    admin.from("profiles").select("id", { count: "exact", head: true })
      .eq("trainer_id", trainerId)
      .eq("archived", false),
  ]);

  const plan = profileRes.data?.plan ?? "starter";
  const trialEndsAt = profileRes.data?.trial_ends_at ?? null;
  const planExpiresAt = profileRes.data?.plan_expires_at ?? null;
  const current = countRes.count ?? 0;
  const limit = getEffectiveLimit(plan, trialEndsAt, planExpiresAt);

  return { allowed: current < limit, current, limit, plan };
}

export async function createStudentAction(formData: FormData) {
  const fullName = (formData.get("fullName") as string | null)?.trim();
  const email = (formData.get("email") as string | null)?.trim();
  const password = formData.get("password") as string | null;

  if (!fullName || !email || !password) {
    return { error: "Todos los campos son obligatorios" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Role guard — only trainers can create students
  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "trainer") return { error: "No autorizado" };

  // Plan limit check
  const { allowed, current, limit, plan } = await checkStudentLimit(user.id);
  if (!allowed) {
    return { error: `PLAN_LIMIT:${current}:${limit}:${plan}` };
  }

  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "student", full_name: fullName, trainer_id: user.id },
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Error al crear el usuario" };
  }

  const { error: profileErr } = await admin
    .from("profiles")
    .update({ full_name: fullName, trainer_id: user.id, signup_source: "trainer_invite" })
    .eq("id", data.user.id);

  if (profileErr) {
    // Sin entrenador quedaría huérfano: se deshace el alta para poder reintentar
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "No se pudo asignar el alumno a tu cuenta. Intentá de nuevo." };
  }

  revalidatePath("/dashboard/students");
  return { success: true };
}

export async function inviteStudentAction(formData: FormData) {
  const fullName = (formData.get("fullName") as string | null)?.trim();
  const email = (formData.get("email") as string | null)?.trim().toLowerCase();

  if (!fullName || !email) {
    return { error: "Todos los campos son obligatorios" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Role guard — only trainers can invite students
  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "trainer") return { error: "No autorizado" };

  // Plan limit check
  const { allowed, current, limit, plan } = await checkStudentLimit(user.id);
  if (!allowed) {
    return { error: `PLAN_LIMIT:${current}:${limit}:${plan}` };
  }

  const admin = createAdminClient();

  // ── Duplicate detection ──────────────────────────────────────────────────
  const { data: existing } = await admin
    .from("profiles")
    .select("id, role, trainer_id")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    if (existing.role === "trainer") {
      return { error: "Este email ya tiene una cuenta de entrenador en TrackFit. No puede ser alumno." };
    }
    if (existing.trainer_id && existing.trainer_id === user.id) {
      return { error: "Este alumno ya está vinculado a tu cuenta. Podés encontrarlo en tu lista de alumnos." };
    }
    if (existing.trainer_id && existing.trainer_id !== user.id) {
      return { error: "Este email ya tiene una cuenta de alumno vinculada a otro entrenador." };
    }
    // Profile exists but trainer_id is null (orphaned / incomplete invite) → allow re-invite below
  }

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { role: "student", full_name: fullName, trainer_id: user.id },
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Error al enviar la invitación" };
  }

  // The trigger creates the profile row; update it with name and trainer_id.
  // This is critical — if it fails, the student is orphaned (no trainer_id).
  const { error: profileErr } = await admin
    .from("profiles")
    .update({ full_name: fullName, trainer_id: user.id, signup_source: "trainer_invite" })
    .eq("id", data.user.id);

  if (profileErr) {
    // The invite email was already sent but the profile link failed.
    // Return a specific error so the trainer knows to follow up manually.
    console.error("[inviteStudentAction] Profile update failed:", profileErr.message);
    return {
      error:
        "La invitación fue enviada pero hubo un error al vincular el alumno. " +
        "Contactá soporte con el email: " + email,
    };
  }

  revalidatePath("/dashboard/students");
  return { success: true };
}

export async function archiveStudentAction(studentId: string, archived: boolean) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ archived })
    .eq("id", studentId)
    .eq("trainer_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/students");
  revalidatePath(`/dashboard/students/${studentId}`);
  return { success: true };
}

export async function updateStudentNotesAction(studentId: string, notes: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("profiles")
    .update({ trainer_notes: notes || null })
    .eq("id", studentId)
    .eq("trainer_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}

export async function updateStudentProfileAction(studentId: string, data: {
  start_date: string | null;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  const { error } = await supabase
    .from("profiles")
    .update({ start_date: data.start_date })
    .eq("id", studentId)
    .eq("trainer_id", user.id);

  if (error) return { error: error.message };
  revalidatePath(`/dashboard/students/${studentId}`);
  return { success: true };
}
