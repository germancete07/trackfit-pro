import type { TrainingGoal, TrainingLevel } from "@/lib/types";

/**
 * Recomendador de rutinas por reglas. Puro y sin dependencias: se puede testear
 * solo y corre igual con o sin IA.
 *
 * Es la fuente de verdad de QUÉ rutinas se ofrecen. Gemini, cuando está
 * disponible, sólo redacta el porqué y puede reordenar entre las candidatas que
 * salen de acá. Nunca agrega una rutina que esta función no haya elegido: si el
 * modelo falla, se agota la cuota o no hay API key, el usuario igual recibe una
 * recomendación razonable.
 */

export interface PerfilEntrada {
  goal: TrainingGoal | null;
  level: TrainingLevel | null;
  daysPerWeek: number | null;
  sessionMinutes: number | null;
  /** Tags de equipamiento disponibles (los mismos que normalize_equipment). */
  equipment: string[];
}

export interface RutinaCandidata {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  goal: TrainingGoal | null;
  level: TrainingLevel | null;
  days_per_week: number | null;
  duration_minutes: number | null;
  equipment: string[];
}

export interface Recomendacion {
  rutina: RutinaCandidata;
  puntaje: number;
  /** Razones legibles, en orden de peso. Son el fallback del texto de la IA. */
  razones: string[];
  /** Equipamiento que la rutina pide y el usuario no declaró. */
  faltaEquipo: string[];
}

const ORDEN_NIVEL: TrainingLevel[] = ["beginner", "intermediate", "advanced"];

const NOMBRE_EQUIPO: Record<string, string> = {
  barra: "barra", mancuernas: "mancuernas", maquina: "máquinas", polea: "poleas",
  barra_fija: "barra fija", banco: "banco", banda: "bandas", kettlebell: "kettlebell",
  cardio: "equipo de cardio", cajon: "cajón", peso_corporal: "peso corporal",
  paralelas: "paralelas", discos: "discos", accesorios: "accesorios",
};

const NOMBRE_OBJETIVO: Record<TrainingGoal, string> = {
  hipertrofia: "ganar masa muscular",
  fuerza: "ganar fuerza",
  recomposicion: "recomponer tu físico",
  resistencia: "mejorar tu resistencia",
  descenso_peso: "bajar de peso",
  salud: "tu salud general",
  potencia: "ganar potencia",
};

/**
 * `peso_corporal` nunca se considera faltante: no hace falta tenerlo.
 * El resto sí, pero no descarta la rutina: se avisa y se penaliza.
 */
export function equipoFaltante(pide: string[], tiene: string[]): string[] {
  const disp = new Set(tiene);
  return pide.filter(e => e !== "peso_corporal" && !disp.has(e));
}

function distanciaNivel(a: TrainingLevel | null, b: TrainingLevel | null): number {
  if (!a || !b) return 1;
  return Math.abs(ORDEN_NIVEL.indexOf(a) - ORDEN_NIVEL.indexOf(b));
}

/**
 * Puntúa una rutina contra el perfil. Más alto es mejor.
 *
 * El objetivo pesa más que todo lo demás junto: una rutina de otro objetivo no
 * debería ganarle nunca a una del objetivo pedido, por más que coincida en días
 * y equipamiento.
 */
export function puntuar(r: RutinaCandidata, p: PerfilEntrada): Recomendacion {
  const razones: string[] = [];
  let puntaje = 0;

  if (p.goal && r.goal === p.goal) {
    puntaje += 100;
    razones.push(`Apunta a ${NOMBRE_OBJETIVO[p.goal]}, que es lo que buscás.`);
  }

  const dn = distanciaNivel(r.level, p.level);
  if (p.level && r.level) {
    if (dn === 0) {
      puntaje += 30;
      razones.push("Está pensada para tu nivel.");
    } else if (dn === 1) {
      puntaje += 10;
    } else {
      // Dos escalones de diferencia: o aburre o lastima.
      puntaje -= 25;
    }
  }

  if (p.daysPerWeek && r.days_per_week) {
    const dd = Math.abs(r.days_per_week - p.daysPerWeek);
    puntaje += Math.max(0, 25 - dd * 12);
    if (dd === 0) razones.push(`Son ${r.days_per_week} días por semana, los que tenés.`);
    else if (dd === 1) razones.push(`Son ${r.days_per_week} días por semana.`);
  }

  const falta = equipoFaltante(r.equipment, p.equipment);
  puntaje -= falta.length * 15;
  if (falta.length === 0 && r.equipment.length > 0) {
    razones.push("Usa sólo el equipamiento que tenés.");
  }

  if (p.sessionMinutes && r.duration_minutes) {
    const exceso = r.duration_minutes - p.sessionMinutes;
    // Que sobre tiempo no molesta; que falte, sí.
    if (exceso > 0) puntaje -= Math.min(30, exceso);
    else razones.push(`Entra en ${r.duration_minutes} minutos.`);
  }

  return { rutina: r, puntaje, razones, faltaEquipo: falta };
}

/**
 * Devuelve las mejores, ordenadas. El desempate es por slug para que dos
 * perfiles iguales reciban siempre lo mismo: una recomendación que cambia sola
 * entre recargas no se puede explicar ni depurar.
 */
export function recomendar(
  rutinas: RutinaCandidata[],
  perfil: PerfilEntrada,
  cuantas = 2
): Recomendacion[] {
  return rutinas
    .map(r => puntuar(r, perfil))
    .sort((a, b) => b.puntaje - a.puntaje || a.rutina.slug.localeCompare(b.rutina.slug))
    .slice(0, cuantas);
}

/** Texto de respaldo cuando no hay IA. Sale de las mismas razones puntuadas. */
export function explicacionPorReglas(rec: Recomendacion): string {
  const base = rec.razones.slice(0, 3).join(" ");
  if (rec.faltaEquipo.length === 0) return base;
  const nombres = rec.faltaEquipo.map(e => NOMBRE_EQUIPO[e] ?? e).join(", ");
  return `${base} Ojo: usa ${nombres}, que no marcaste como disponible.`.trim();
}
