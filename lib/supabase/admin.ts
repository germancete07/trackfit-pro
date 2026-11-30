import { createClient } from "@supabase/supabase-js";

/**
 * Se lanza cuando al servidor le faltan las env vars que necesita el cliente
 * admin (service role).
 *
 * Por qué existe: sin esto, `createClient(url, undefined!)` tira un
 * `supabaseKey is required.` pelado desde dentro de supabase-js. En un Server
 * Action esa excepción escapa y Next renderiza `app/error.tsx` — el usuario ve
 * "Algo salió mal" y en los logs no queda nada que diga qué falta.
 *
 * Pasó de verdad: `SUPABASE_SERVICE_ROLE_KEY` estaba cargada en Vercel sólo con
 * target Production, así que en los deploys de Preview el registro moría antes
 * de hablar con Supabase (el login seguía andando porque sólo usa las claves
 * públicas). Ojo con esto al agregar una env var nueva: marcá *todos* los
 * targets que la necesiten, no sólo Production.
 */
export class SupabaseAdminConfigError extends Error {
  readonly missing: string[];

  constructor(missing: string[]) {
    super(
      `Faltan variables de entorno para el cliente admin de Supabase: ${missing.join(", ")}. ` +
        `Revisá que estén cargadas en Vercel para el entorno de este deploy (Production y Preview son targets separados).`
    );
    this.name = "SupabaseAdminConfigError";
    this.missing = missing;
  }
}

export function isSupabaseAdminConfigError(e: unknown): e is SupabaseAdminConfigError {
  return e instanceof SupabaseAdminConfigError;
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // Sólo se reportan los NOMBRES de las variables que faltan, nunca sus valores:
  // este mensaje termina en los logs del servidor.
  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!serviceRoleKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (missing.length > 0) throw new SupabaseAdminConfigError(missing);

  return createClient(url!, serviceRoleKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
