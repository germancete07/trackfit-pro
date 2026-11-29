/**
 * Devuelve un path interno seguro para redirigir después del login.
 * Rechaza URLs absolutas, protocol-relative (//host), backslashes y caracteres
 * de control, que el navegador puede interpretar como otro dominio.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/")) return fallback;
  const hasUnsafeChar = Array.from(next).some(c => c === String.fromCharCode(92) || c.charCodeAt(0) < 32);
  if (next.startsWith("//") || hasUnsafeChar) return fallback;
  try {
    const base = "https://internal.invalid";
    const url = new URL(next, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
