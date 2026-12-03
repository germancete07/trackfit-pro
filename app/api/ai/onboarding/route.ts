import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, isSupabaseAdminConfigError } from "@/lib/supabase/admin";
import {
  explicacionPorReglas,
  recomendar,
  type PerfilEntrada,
  type Recomendacion,
  type RutinaCandidata,
} from "@/lib/recommend";

/**
 * Recomienda rutinas de la biblioteca oficial para el perfil del usuario.
 *
 * Las candidatas SIEMPRE salen de `lib/recommend.ts`, que es determinístico.
 * Gemini sólo reescribe el porqué en lenguaje natural. Si no hay API key, se
 * agota la cuota o el modelo falla, se responde igual con el texto por reglas y
 * `source: "rules"`. La IA nunca es el camino único.
 */

export const runtime = "nodejs";

/** Cupos diarios. El global es el techo de gasto de todo el proyecto. */
const CUPO_USUARIO = 3;
const CUPO_GLOBAL = 300;

const MODELO = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

type Respuesta = {
  source: "ai" | "rules";
  limited?: "user" | "global";
  recomendaciones: {
    templateId: string;
    slug: string;
    name: string;
    daysPerWeek: number | null;
    durationMinutes: number | null;
    porque: string;
    faltaEquipo: string[];
  }[];
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, trainer_id, full_name, fitness_goal, experience_level, training_days_per_week, session_minutes, available_equipment")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "student") {
    return NextResponse.json({ error: "Sólo para alumnos" }, { status: 403 });
  }

  // El perfil del request es opcional: sirve para recomendar durante el wizard,
  // antes de guardar. Si no viene, se usa lo que ya está en profiles.
  const body = (await request.json().catch(() => ({}))) as Partial<PerfilEntrada>;
  const perfil: PerfilEntrada = {
    goal: body.goal ?? profile.fitness_goal ?? null,
    level: body.level ?? profile.experience_level ?? null,
    daysPerWeek: body.daysPerWeek ?? profile.training_days_per_week ?? null,
    sessionMinutes: body.sessionMinutes ?? profile.session_minutes ?? null,
    equipment: body.equipment ?? profile.available_equipment ?? [],
  };

  // La policy templates_official_read ya limita a oficiales publicadas.
  const { data: rutinas } = await supabase
    .from("session_templates")
    .select("id, slug, name, description, goal, level, days_per_week, duration_minutes, equipment")
    .eq("is_official", true)
    .eq("is_published", true);

  const candidatas = (rutinas ?? []) as RutinaCandidata[];
  if (candidatas.length === 0) {
    return NextResponse.json({ source: "rules", recomendaciones: [] } satisfies Respuesta);
  }

  const elegidas = recomendar(candidatas, perfil, 2);

  let admin: ReturnType<typeof createAdminClient> | null = null;
  try {
    admin = createAdminClient();
  } catch (e) {
    if (!isSupabaseAdminConfigError(e)) throw e;
    console.error("[ai/onboarding] Configuración incompleta:", e.message);
  }

  // Cuota antes de llamar al modelo: lo que se cuida es el gasto, no el cómputo.
  let limited: "user" | "global" | undefined;
  if (admin && process.env.GEMINI_API_KEY) {
    const { data: cupo, error } = await admin.rpc("consume_ai_quota", {
      p_user: user.id,
      p_feature: "onboarding",
      p_user_limit: CUPO_USUARIO,
      p_global_limit: CUPO_GLOBAL,
    });
    if (error) {
      console.error("[ai/onboarding] cuota:", error.message);
      limited = "global"; // ante la duda, no se gasta
    } else if (cupo !== "ok") {
      limited = cupo as "user" | "global";
    }
  }

  // Sin cliente admin no hay forma de contar la cuota, y llamar al modelo sin
  // contador es gasto sin techo. Mejor responder por reglas: falla CERRADO.
  // Es justo lo que pasaría en un Preview sin SUPABASE_SERVICE_ROLE_KEY.
  if (!admin && process.env.GEMINI_API_KEY) {
    console.warn("[ai/onboarding] Sin cliente admin no se puede medir la cuota: se responde por reglas.");
  }
  const puedeIA = Boolean(process.env.GEMINI_API_KEY) && admin !== null && !limited;
  let textos: string[] | null = null;

  if (puedeIA) {
    textos = await redactarConGemini(elegidas, perfil).catch(e => {
      console.error("[ai/onboarding] Gemini:", e instanceof Error ? e.message : e);
      return null;
    });
  }

  const source: "ai" | "rules" = textos ? "ai" : "rules";
  const respuesta: Respuesta = {
    source,
    ...(limited ? { limited } : {}),
    recomendaciones: elegidas.map((rec, i) => ({
      templateId: rec.rutina.id,
      slug: rec.rutina.slug,
      name: rec.rutina.name,
      daysPerWeek: rec.rutina.days_per_week,
      durationMinutes: rec.rutina.duration_minutes,
      porque: textos?.[i]?.trim() || explicacionPorReglas(rec),
      faltaEquipo: rec.faltaEquipo,
    })),
  };

  // Queda registrado qué se recomendó y con qué entrada, para poder revisarlo
  // después. Lo escribe el servidor: la tabla no es escribible por el usuario.
  if (admin) {
    const { error } = await admin.from("ai_recommendations").insert({
      user_id: user.id,
      feature: "onboarding",
      source,
      model: source === "ai" ? MODELO : null,
      input: perfil,
      result: respuesta.recomendaciones,
    });
    if (error) console.warn("[ai/onboarding] no se registró:", error.message);
  }

  return NextResponse.json(respuesta);
}

/**
 * Pide a Gemini un texto corto por rutina. Devuelve null ante cualquier
 * problema: el llamador ya tiene el texto por reglas.
 *
 * El modelo recibe sólo las rutinas ya elegidas y no puede agregar otras: se le
 * pide exactamente un texto por rutina, en orden.
 */
async function redactarConGemini(
  elegidas: Recomendacion[],
  perfil: PerfilEntrada
): Promise<string[] | null> {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const prompt = [
    "Sos el asistente de una app de entrenamiento argentina. Escribís en español rioplatense, de vos.",
    "Para cada rutina, explicá en una o dos oraciones por qué le conviene a esta persona.",
    "No inventes rutinas ni ejercicios. No prometas resultados ni hables de kilos a bajar.",
    "No des consejo médico. Tono directo y sin exageraciones.",
    "",
    `Perfil: objetivo ${perfil.goal ?? "sin definir"}, nivel ${perfil.level ?? "sin definir"}, ` +
      `${perfil.daysPerWeek ?? "?"} días por semana, ${perfil.sessionMinutes ?? "?"} minutos por sesión, ` +
      `equipamiento: ${perfil.equipment.join(", ") || "ninguno declarado"}.`,
    "",
    "Rutinas, en orden:",
    ...elegidas.map((r, i) =>
      `${i + 1}. ${r.rutina.name} — ${r.rutina.description ?? ""} ` +
      `(${r.rutina.days_per_week} días, ${r.rutina.duration_minutes} min, nivel ${r.rutina.level}). ` +
      `Motivos detectados: ${r.razones.join(" ")}` +
      (r.faltaEquipo.length ? ` Le falta: ${r.faltaEquipo.join(", ")}.` : "")
    ),
  ].join("\n");

  const response = await ai.models.generateContent({
    model: MODELO,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          textos: {
            type: "array",
            items: { type: "string" },
            description: "Un texto por rutina, en el mismo orden que la lista.",
          },
        },
        required: ["textos"],
      },
    },
  });

  const raw = response.text;
  if (!raw) return null;
  const parsed = JSON.parse(raw) as { textos?: unknown };
  if (!Array.isArray(parsed.textos)) return null;

  const textos = parsed.textos.map(t => (typeof t === "string" ? t : ""));
  // Si el modelo devolvió de menos, los faltantes caen al texto por reglas.
  return textos.length >= elegidas.length ? textos.slice(0, elegidas.length) : null;
}
