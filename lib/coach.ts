import { GOAL_LABEL, type TrainingGoal } from "@/lib/types";

/**
 * Contacto del entrenador para los botones de asesoramiento y de reporte.
 *
 * Son `NEXT_PUBLIC_*` porque los arma el navegador con datos que el usuario ya
 * tiene en pantalla. No hay secreto: un número de WhatsApp y un usuario de
 * Instagram son públicos por definición.
 *
 * Si falta alguna, el botón correspondiente no se muestra. Nunca se inventa un
 * destino ni se deja un link roto.
 */
const RAW_WHATSAPP = process.env.NEXT_PUBLIC_COACH_WHATSAPP ?? "";
const RAW_INSTAGRAM = process.env.NEXT_PUBLIC_COACH_INSTAGRAM ?? "";

/** wa.me exige sólo dígitos con código de país, sin +, espacios ni guiones. */
export const COACH_WHATSAPP = RAW_WHATSAPP.replace(/\D/g, "");
export const COACH_INSTAGRAM = RAW_INSTAGRAM.replace(/^@+/, "").trim();

export const hasCoachContact = Boolean(COACH_WHATSAPP || COACH_INSTAGRAM);

export function whatsappUrl(message: string): string | null {
  if (!COACH_WHATSAPP) return null;
  return `https://wa.me/${COACH_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

export function instagramUrl(): string | null {
  if (!COACH_INSTAGRAM) return null;
  return `https://instagram.com/${COACH_INSTAGRAM}`;
}

/**
 * Mensaje de pedido de asesoramiento. Lleva nombre y objetivo porque es lo que
 * le ahorra la primera pregunta al entrenador, nada más: ni peso, ni edad, ni
 * medidas. Esos datos son del alumno y no viajan en un link.
 */
export function advisoryMessage(fullName: string | null, goal: TrainingGoal | null): string {
  const nombre = fullName?.trim().split(" ")[0];
  const objetivo = goal ? GOAL_LABEL[goal].toLowerCase() : null;
  return [
    "Hola! Te escribo desde TrackFit Pro.",
    nombre ? `Soy ${nombre}.` : null,
    objetivo ? `Mi objetivo es ${objetivo}.` : null,
    "Me gustaría consultarte por un asesoramiento personalizado.",
  ].filter(Boolean).join(" ");
}

/**
 * Mensaje de reporte. Incluye pantalla y navegador para poder reproducir el
 * problema; el texto de lo que pasó lo escribe el usuario.
 */
export function reportMessage(pantalla: string, detalle: string, userAgent: string): string {
  return [
    "Hola! Quiero reportar algo de TrackFit Pro.",
    "",
    `Qué pasó: ${detalle.trim() || "(sin detalle)"}`,
    `Pantalla: ${pantalla}`,
    `Dispositivo: ${shortUserAgent(userAgent)}`,
  ].join("\n");
}

/** Resumen legible del user agent: la cadena completa no la lee nadie. */
export function shortUserAgent(ua: string): string {
  if (!ua) return "desconocido";
  const so = /iPhone|iPad/.test(ua) ? "iOS"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /Mac OS X/.test(ua) ? "Mac"
    : /Linux/.test(ua) ? "Linux"
    : "otro";
  const nav = /Edg\//.test(ua) ? "Edge"
    : /OPR\//.test(ua) ? "Opera"
    : /Chrome\//.test(ua) ? "Chrome"
    : /Firefox\//.test(ua) ? "Firefox"
    : /Safari\//.test(ua) ? "Safari"
    : "otro";
  return `${so}, ${nav}`;
}
