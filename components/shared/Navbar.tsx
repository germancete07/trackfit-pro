"use client";

import { Ellipsis, LogOut, Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { createClient } from "@/lib/supabase/client";
import type { Notification, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { isActiveLink, navFor, type NavLink } from "./navLinks";
import { NotificationBell } from "./NotificationBell";

interface NavbarProps {
  profile: Profile;
  unreadCount?: number;
  unreadMessages?: number;
  notifications?: Notification[];
}

export async function logout() {
  await createClient().auth.signOut();
  // Full page reload (not router.push): the anti-flash theme script in
  // app/layout.tsx only runs on document load. Without this, the `dark` class
  // stays stuck from the dashboard on /login (white text on white inputs).
  window.location.href = "/login";
}

export function Navbar({ profile, unreadCount = 0, unreadMessages = 0, notifications = [] }: NavbarProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const { mobile, more, desktop } = navFor(profile);
  const isTrainer = profile.role === "trainer";
  const appName = (isTrainer && profile.space_name) || "TrackFit Pro";

  useEffect(() => setMoreOpen(false), [pathname]);

  const badgeFor = (link: NavLink) => (link.badge === "messages" ? unreadMessages : 0);
  const moreActive = more.some(l => isActiveLink(pathname, l))
    || ["/dashboard/profile", "/dashboard/settings"].some(h => pathname.startsWith(h));

  return (
    <>
      {/* ── Escritorio: menú lateral ── */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-56 flex-col overflow-y-auto border-r border-line bg-surface md:flex">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-3 px-4 pb-4 pt-6">
          <Logo />
          <span className="truncate text-sm font-bold text-ink">{appName}</span>
        </Link>

        <nav aria-label="Principal" className="flex flex-1 flex-col gap-0.5 px-3">
          {desktop.map(link => (
            <SidebarLink key={link.href} link={link} active={isActiveLink(pathname, link)} badge={badgeFor(link)} />
          ))}
        </nav>

        <div className="flex flex-col gap-0.5 border-t border-line px-3 py-3">
          <div className="flex items-center gap-3 px-2 py-1 text-sm font-medium text-ink-muted">
            <NotificationBell count={unreadCount} notifications={notifications} userRole={profile.role} />
            Notificaciones
          </div>
          <SidebarLink
            link={{ href: "/dashboard/settings", label: "Configuración", icon: Settings }}
            active={pathname.startsWith("/dashboard/settings")}
          />
          <Link
            href="/dashboard/profile"
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              pathname.startsWith("/dashboard/profile") ? "bg-accent/10 text-accent" : "text-ink-muted hover:bg-ink/5 hover:text-ink"
            )}
          >
            <Avatar profile={profile} size={24} />
            <span className="truncate">{profile.full_name || "Mi perfil"}</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" aria-hidden /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Celular: encabezado ── */}
      <header className="app-header safe-top fixed inset-x-0 top-0 z-40 border-b border-line bg-canvas/95 md:hidden">
        <div className="flex h-14 items-center justify-between gap-2 pl-4 pr-2">
          <Link href="/dashboard" className="flex min-h-11 min-w-0 items-center gap-2.5">
            <Logo />
            <span className="truncate text-sm font-bold text-ink">{appName}</span>
          </Link>
          <div className="flex items-center">
            <NotificationBell count={unreadCount} notifications={notifications} userRole={profile.role} />
            <Link
              href="/dashboard/settings"
              aria-label="Configuración"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-ink/5 hover:text-ink"
            >
              <Settings className="h-5 w-5" aria-hidden />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Celular: barra inferior ── */}
      <nav aria-label="Principal" className="bottom-nav safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface md:hidden">
        <div className="mx-auto flex h-16 max-w-lg items-stretch">
          {mobile.map(link => {
            const active = isActiveLink(pathname, link);
            const badge = badgeFor(link);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                aria-label={badge > 0 ? `${link.label}, ${badge} sin leer` : undefined}
                className={cn(tabClass, active ? "text-accent" : "text-ink-muted")}
              >
                <TabContent icon={link.icon} label={link.label} active={active} badge={badge} />
              </Link>
            );
          })}
          {more.length > 0 && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className={cn(tabClass, moreActive ? "text-accent" : "text-ink-muted")}
            >
              <TabContent icon={Ellipsis} label="Más" active={moreActive} badge={more.reduce((n, l) => n + badgeFor(l), 0)} />
            </button>
          )}
        </div>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Más">
        <div className="-mx-2 -my-2 flex flex-col">
          {more.map(link => (
            <SidebarLink key={link.href} link={link} active={isActiveLink(pathname, link)} badge={badgeFor(link)} />
          ))}
          <div className="my-2 border-t border-line" />
          <Link href="/dashboard/profile" className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink">
            <Avatar profile={profile} size={24} />
            <span className="truncate">{profile.full_name || "Mi perfil"}</span>
          </Link>
          <SidebarLink
            link={{ href: "/dashboard/settings", label: "Configuración", icon: Settings }}
            active={pathname.startsWith("/dashboard/settings")}
          />
          <button type="button" onClick={logout} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink">
            <LogOut className="h-5 w-5 flex-shrink-0" aria-hidden /> Cerrar sesión
          </button>
        </div>
      </Sheet>
    </>
  );
}

const tabClass = "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors";

function TabContent({ icon: Icon, label, active, badge }: { icon: NavLink["icon"]; label: string; active: boolean; badge: number }) {
  return (
    <>
      {active && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-accent" aria-hidden />}
      <span className="relative">
        <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} aria-hidden />
        {badge > 0 && (
          <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold tabular-nums text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </span>
      <span className="max-w-full truncate px-0.5 leading-none">{label}</span>
    </>
  );
}

function SidebarLink({ link, active, badge = 0 }: { link: NavLink; active: boolean; badge?: number }) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
        active ? "bg-accent/10 text-accent" : "text-ink-muted hover:bg-ink/5 hover:text-ink"
      )}
    >
      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden />
      <span className="flex-1 truncate">{link.label}</span>
      {badge > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold tabular-nums text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      )}
    </Link>
  );
}

function Logo() {
  return (
    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-accent-fill text-xs font-black text-white" aria-hidden>
      TF
    </span>
  );
}

function Avatar({ profile, size }: { profile: Profile; size: number }) {
  return (
    <span
      className="relative flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-fill text-xs font-bold text-white"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {profile.avatar_url
        ? <Image src={profile.avatar_url} alt="" fill sizes={`${size}px`} className="object-cover" />
        : profile.full_name?.charAt(0).toUpperCase() || "?"}
    </span>
  );
}
