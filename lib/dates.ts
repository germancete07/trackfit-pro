/**
 * Fechas de calendario ("YYYY-MM-DD") en hora de Argentina.
 *
 * No usar `new Date().toISOString().split("T")[0]` para "hoy": eso es la fecha
 * UTC, que desde las 21:00 de Argentina ya es el día siguiente. Los timestamps
 * (completed_at, logged_at) sí siguen guardándose en ISO/UTC.
 */
export const APP_TIME_ZONE = "America/Argentina/Buenos_Aires";

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Fecha de calendario argentina de un instante dado. */
export function dateStrAR(instant: Date = new Date()): string {
  const parts = formatter.formatToParts(instant);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Hoy en Argentina. */
export function todayAR(): string {
  return dateStrAR();
}

// De acá para abajo se opera sobre strings a mediodía UTC: sin husos ni DST.
function atNoon(dateStr: string): Date {
  return new Date(dateStr + "T12:00:00Z");
}

export function addDays(dateStr: string, days: number): string {
  const d = atNoon(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Día de la semana: 0 = domingo … 6 = sábado. */
export function dayOfWeek(dateStr: string): number {
  return atNoon(dateStr).getUTCDay();
}

/** Lunes de la semana a la que pertenece la fecha. */
export function mondayOf(dateStr: string): string {
  const dow = dayOfWeek(dateStr);
  return addDays(dateStr, dow === 0 ? -6 : 1 - dow);
}

/** Fecha local de un Date construido con componentes locales (grillas de calendario). */
export function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
