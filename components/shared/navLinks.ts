import {
  BookOpen, CalendarDays, ChartColumn, ClipboardList, Dumbbell, House, MessageCircle, TrendingUp, UserRound, Users, Video,
  type LucideIcon,
} from "lucide-react";
import type { Profile } from "@/lib/types";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Activa solo con la ruta exacta */
  exact?: boolean;
  badge?: "messages";
  /** Otras rutas que también la marcan activa */
  also?: string[];
}

const chat: NavLink = { href: "/dashboard/chat", label: "Chat", icon: MessageCircle, badge: "messages" };
const profileLink: NavLink = {
  href: "/dashboard/profile", label: "Perfil", icon: UserRound,
  also: ["/dashboard/settings", "/dashboard/measurements", "/dashboard/progress-photos", "/dashboard/corrections"],
};
const today: NavLink = { href: "/dashboard", label: "Hoy", icon: Dumbbell, exact: true };
const progress: NavLink = { href: "/dashboard/progress", label: "Progreso", icon: TrendingUp, also: ["/dashboard/history"] };
const calendar: NavLink = { href: "/dashboard/calendar", label: "Calendario", icon: CalendarDays };
const myRoutines: NavLink = { href: "/dashboard/my-sessions", label: "Rutinas", icon: ClipboardList };
const routineLibrary: NavLink = { href: "/dashboard/routine-library", label: "Biblioteca", icon: BookOpen };

const trainerPrimary: NavLink[] = [
  { href: "/dashboard", label: "Inicio", icon: House, exact: true },
  { href: "/dashboard/students", label: "Alumnos", icon: Users },
  { href: "/dashboard/routines", label: "Rutinas", icon: ClipboardList, also: ["/dashboard/templates"] },
  { ...calendar, label: "Agenda" },
];
const trainerMore: NavLink[] = [
  chat,
  { href: "/dashboard/corrections", label: "Correcciones", icon: Video },
  { href: "/dashboard/library", label: "Biblioteca", icon: BookOpen },
  { href: "/dashboard/stats", label: "Estadísticas", icon: ChartColumn },
];

export interface NavConfig {
  /** Barra inferior en celular */
  mobile: NavLink[];
  /** Hoja "Más" en celular (solo entrenador) */
  more: NavLink[];
  /** Menú lateral en escritorio */
  desktop: NavLink[];
}

export function navFor(profile: Pick<Profile, "role" | "trainer_id">): NavConfig {
  if (profile.role === "trainer") {
    return { mobile: trainerPrimary, more: trainerMore, desktop: [...trainerPrimary, ...trainerMore] };
  }
  if (profile.trainer_id) {
    return {
      mobile: [today, { ...myRoutines, also: ["/dashboard/calendar"] }, progress, chat, profileLink],
      more: [],
      desktop: [today, myRoutines, calendar, progress, chat],
    };
  }
  // Independiente: sin Chat (no tiene con quién) y con la Biblioteca pública,
  // que es de donde saca sus rutinas. Cinco pestañas es el tope en celular.
  return {
    mobile: [today, myRoutines, routineLibrary, progress, profileLink],
    more: [],
    desktop: [today, myRoutines, routineLibrary, calendar, progress],
  };
}

export function isActiveLink(pathname: string, link: NavLink): boolean {
  if (link.exact) return pathname === link.href;
  return [link.href, ...(link.also ?? [])].some(h => pathname === h || pathname.startsWith(h + "/"));
}
