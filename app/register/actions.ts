"use server";

import { createAdminClient, isSupabaseAdminConfigError } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function registerTrainerAction(formData: FormData) {
  const fullName = (formData.get("full_name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const spaceName = (formData.get("space_name") as string)?.trim();

  if (!fullName || !email || !password || !spaceName) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }

  // Sin este catch, una env var faltante escapa del Server Action y Next
  // renderiza app/error.tsx — el usuario ve "Algo salió mal" y no hay forma de
  // distinguir un problema de configuración de un bug del registro.
  let supabase: ReturnType<typeof createAdminClient>;
  try {
    supabase = createAdminClient();
  } catch (e) {
    if (!isSupabaseAdminConfigError(e)) throw e;
    // Qué variable falta queda en el log del servidor, no en pantalla.
    console.error("[register] Configuración incompleta:", e.message);
    return { error: "El registro no está disponible en este momento. Probá de nuevo más tarde." };
  }

  // Nunca se reutiliza una cuenta existente: quien se registra no probó ser dueño
  // del email, así que pisar su contraseña o su rol permitiría tomar cuentas ajenas.
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: "trainer", full_name: fullName },
  });

  if (authError || !authData.user) {
    if (authError?.code === "email_exists" || authError?.message.toLowerCase().includes("already")) {
      return { error: "Ya existe una cuenta con ese email. Iniciá sesión o recuperá tu contraseña." };
    }
    console.error("[register] Auth error:", authError?.message);
    return { error: "Error al crear la cuenta. Intentá de nuevo." };
  }

  const userId = authData.user.id;

  // Upsert core profile fields
  const { error: profileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        email,
        full_name: fullName,
        role: "trainer",
        space_name: spaceName,
        preferred_training_days: [],
        archived: false,
      },
      { onConflict: "id" }
    );

  if (profileError) {
    console.error("[register] Profile upsert error:", profileError.message);
    // Deshacer el alta recién hecha para que se pueda reintentar con el mismo email
    await supabase.auth.admin.deleteUser(userId);
    return { error: "Error al configurar tu cuenta. Intentá de nuevo." };
  }

  // Set plan fields if migration_v11 has been applied (silently skips if not)
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await supabase
    .from("profiles")
    .update({ plan: "starter", trial_ends_at: trialEndsAt, onboarding_completed: false })
    .eq("id", userId)
    .then(({ error }) => {
      if (error) console.warn("[register] Plan fields not set:", error.message);
    });

  redirect("/login?registered=1");
}
