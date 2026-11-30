"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient, isSupabaseAdminConfigError } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit } from "@/lib/rateLimit";

/** Altas por IP y por día. Generoso para una casa o un gimnasio con NAT. */
const SIGNUP_LIMIT_PER_DAY = 10;

const RATE_LIMITED =
  "Demasiados intentos desde esta conexión. Probá de nuevo mañana o escribinos.";

type FieldErrors = { error: string } | null;

function validate(fullName: string, email: string, password: string): FieldErrors {
  if (!fullName || !email || !password) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  return null;
}

/**
 * Origen real del request. En los Previews de Vercel el host cambia por deploy,
 * así que no sirve una env var fija: el link de verificación tiene que volver
 * al mismo sitio desde el que se registró.
 *
 * Ojo: cada origen que se use acá tiene que estar en Authentication → URL
 * Configuration → Redirect URLs de Supabase, o el link no valida.
 */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`;
  return process.env.NEXT_PUBLIC_APP_URL ?? "https://trackfit-pro.vercel.app";
}

// ── Entrenador ──────────────────────────────────────────────────────────────
// Sigue creándose con `email_confirm: true` (sin verificación): es el flujo que
// ya andaba y que hoy sostiene a los entrenadores reales. Sólo el alta libre de
// alumnos verifica el email.

export async function registerTrainerAction(formData: FormData) {
  const fullName = (formData.get("full_name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const spaceName = (formData.get("space_name") as string)?.trim();

  const invalid = validate(fullName, email, password);
  if (invalid) return invalid;
  if (!spaceName) return { error: "Todos los campos son obligatorios." };

  if (!(await consumeRateLimit("signup", SIGNUP_LIMIT_PER_DAY))) {
    return { error: RATE_LIMITED };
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
        signup_source: "self",
      },
      { onConflict: "id" }
    );

  if (profileError) {
    console.error("[register] Profile upsert error:", profileError.message);
    // Deshacer el alta recién hecha para que se pueda reintentar con el mismo email
    await supabase.auth.admin.deleteUser(userId);
    return { error: "Error al configurar tu cuenta. Intentá de nuevo." };
  }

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

// ── Alumno independiente ────────────────────────────────────────────────────

export async function registerStudentAction(formData: FormData) {
  const fullName = (formData.get("full_name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  const invalid = validate(fullName, email, password);
  if (invalid) return invalid;

  if (!(await consumeRateLimit("signup", SIGNUP_LIMIT_PER_DAY))) {
    return { error: RATE_LIMITED };
  }

  // Cliente con la clave pública, NO el admin: `signUp` es lo único que dispara
  // el mail de verificación. `admin.createUser` con email_confirm lo saltearía,
  // que es justo lo que no queremos acá.
  const supabase = await createClient();
  const origin = await requestOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      // handle_new_user (v39) sólo lee full_name: el rol y el trainer_id los
      // decide la base, nunca el metadata. Mandar más acá no cambia nada.
      data: { full_name: fullName },
    },
  });

  if (error) {
    console.error("[register] Signup error:", error.message);
    if (error.message.toLowerCase().includes("rate")) return { error: RATE_LIMITED };
    return { error: "No pudimos crear la cuenta. Probá de nuevo en un rato." };
  }

  // Con la verificación de email prendida, Supabase devuelve un usuario sin
  // identities cuando el email YA existe, en vez de un error: así no se puede
  // averiguar quién está registrado. Por eso la respuesta es siempre la misma.
  const yaExistia = (data.user?.identities?.length ?? 0) === 0;

  if (data.session) {
    // Vino sesión: la verificación de email está APAGADA en el proyecto y la
    // cuenta quedó activa sin confirmar nada. Funciona, pero no es lo acordado.
    console.warn(
      "[register] La confirmación de email está desactivada en Supabase: " +
        "el alta libre no está verificando nada. " +
        "Authentication → Sign In / Providers → Email → Confirm email."
    );
  }

  if (!yaExistia && data.user) {
    // El perfil lo creó handle_new_user; sólo marcamos la procedencia, que el
    // usuario no puede escribir por sí mismo (guard_profile_columns, v45).
    try {
      const admin = createAdminClient();
      const { error: srcError } = await admin
        .from("profiles")
        .update({ signup_source: "self" })
        .eq("id", data.user.id);
      if (srcError) console.warn("[register] signup_source no marcado:", srcError.message);
    } catch (e) {
      if (!isSupabaseAdminConfigError(e)) throw e;
      console.error("[register] Configuración incompleta:", e.message);
    }
  }

  return {
    ok: true as const,
    message:
      "Te mandamos un mail para confirmar tu cuenta. Revisá tu bandeja y también el correo no deseado.",
  };
}
