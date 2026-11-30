import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthHashHandler } from "@/components/auth/AuthHashHandler";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "TrackFit Pro",
  description: "Entrená con un plan, registrá cada serie y seguí tu progreso",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TrackFit Pro",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0D0C14",
  viewportFit: "cover",
};

// Anti-flash script: applied before first paint to avoid white flash in dark mode.
// Dark mode only applies inside the dashboard — public pages (landing, login,
// register) are always light, so we never add the `dark` class outside /dashboard.
//
// Sin preferencia guardada (stored === null, nunca tocó Configuración) el
// dashboard arranca oscuro directo, sin consultar el SO — mismo criterio que
// la landing. 'system' guardado sí es una elección explícita (el usuario la
// eligió a propósito en Configuración) y se sigue resolviendo vía matchMedia.
// La causa raíz de por qué las cuentas nunca llegaban a este caso null ya se
// resolvió en supabase/migration_v38.sql (DEFAULT de columna); esto queda
// como defensa de todos modos, sin costo.
const themeScript = `
try {
  var isDashboard = window.location.pathname.indexOf('/dashboard') === 0;
  var stored = localStorage.getItem('tf-theme');
  var wantsDark;
  if (stored === 'light') {
    wantsDark = false;
  } else if (stored === 'dark') {
    wantsDark = true;
  } else if (stored === 'system') {
    wantsDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  } else {
    wantsDark = true;
  }
  if (isDashboard && wantsDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
} catch(e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AuthHashHandler />
        {children}
      </body>
    </html>
  );
}
