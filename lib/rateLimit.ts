import { createHash } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sal fija del hash de IP. No es un secreto criptográfico: el objetivo no es
 * resistir a quien ya tiene la base, sino no dejar escrito en una tabla quién
 * entró desde qué dirección. Para contar repeticiones alcanza, porque la misma
 * IP siempre da el mismo hash dentro del día.
 */
const IP_SALT = "trackfit-rate-limit-v1";

/** Hash corto y estable de la IP del request. */
export function hashKey(value: string): string {
  return createHash("sha256").update(IP_SALT).update(value).digest("hex").slice(0, 32);
}

/**
 * IP del visitante detrás del proxy de Vercel. `x-forwarded-for` puede traer
 * una cadena: el primer elemento es el cliente.
 */
export async function requestIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim();
  return ip || null;
}

/**
 * Consume un intento del cupo diario. Devuelve true si entra, false si ya se
 * pasó del tope.
 *
 * Falla ABIERTO: si la IP no se puede determinar o la base no responde, deja
 * pasar. Un límite de abuso no debería poder dejar afuera a un usuario legítimo
 * por un problema nuestro; para eso están los límites propios de Supabase Auth.
 */
export async function consumeRateLimit(bucket: string, limit: number): Promise<boolean> {
  const ip = await requestIp();
  if (!ip) return true;

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_bucket: bucket,
      p_key: hashKey(ip),
      p_limit: limit,
    });
    if (error) {
      console.error(`[rateLimit] ${bucket}:`, error.message);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.error(`[rateLimit] ${bucket}:`, e instanceof Error ? e.message : e);
    return true;
  }
}
