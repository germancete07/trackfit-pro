import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { PLANS } from "@/lib/plans";
import { Bebas_Neue, Oswald } from "next/font/google";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-bebas",
});

const oswald = Oswald({
  weight: ["500", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-oswald",
});

const priceFormatter = new Intl.NumberFormat("es-AR");

const APP_URL = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  title: "TrackFit Pro — Entrená a tus alumnos, todo en un solo lugar",
  description:
    "Gestioná alumnos, asigná rutinas, revisá videos y seguí el progreso — gratis durante la beta. Sin tarjeta de crédito.",
  openGraph: {
    title: "TrackFit Pro — Entrená a tus alumnos, todo en un solo lugar",
    description:
      "Gestioná alumnos, asigná rutinas, revisá videos y seguí el progreso — gratis durante la beta. Sin tarjeta de crédito.",
    type: "website",
    ...(APP_URL ? { url: APP_URL } : {}),
  },
};

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: "#0D0C14",
        colorScheme: "dark",
        ["--accent" as any]: "#8B7FFF",
      }}
    >

      {/* ── Navbar ── */}
      <nav
        className="sticky top-0 z-40 flex items-center justify-between px-6 py-4"
        style={{
          background: "rgba(13,12,20,0.85)",
          backdropFilter: "blur(12px)",
          borderBottom: "0.5px solid rgba(255,255,255,0.08)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-xl flex items-center justify-center shadow-sm"
            style={{ background: "#534AB7" }}
          >
            <span className="text-white text-xs font-black">TF</span>
          </div>
          <span className="font-black tracking-tight" style={{ color: "#F5F3EE" }}>TrackFit Pro</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="navbar-link text-sm font-semibold transition-colors"
          >
            Iniciar sesión
          </Link>
          <Link
            href="/register"
            className="btn-glow-hover text-sm font-semibold text-white px-4 py-2 rounded-xl shadow-sm"
            style={{ background: "#534AB7" }}
          >
            Empezar gratis
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section
        className={`${oswald.variable} relative overflow-hidden flex flex-col items-center text-center px-6 pt-20 pb-16`}
        style={{ background: "#0D0C14" }}
      >
        <div
          aria-hidden="true"
          className="animate-float-blob pointer-events-none absolute -top-16 -right-20 h-64 w-64 sm:-top-24 sm:-right-24 sm:h-[420px] sm:w-[420px] rounded-full"
          style={{ background: "#534AB7", opacity: 0.35, filter: "blur(90px)", animationDuration: "8s" }}
        />
        <div
          aria-hidden="true"
          className="animate-float-blob pointer-events-none absolute top-1/2 -left-24 h-52 w-52 sm:-left-32 sm:h-80 sm:w-80 rounded-full"
          style={{ background: "var(--accent)", opacity: 0.25, filter: "blur(80px)", animationDuration: "10s", animationDirection: "reverse" }}
        />
        <div className="relative z-10 flex flex-col items-center gap-6">
          <span
            className="animate-hero-reveal text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full"
            style={{ background: "rgba(83,74,183,0.25)", color: "#B8B2F0", letterSpacing: "0.1em" }}
          >
            🚀 Beta gratuita · Sin tarjeta de crédito
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 600 60"
            className="w-full max-w-md h-10 pointer-events-none"
          >
            <polyline
              points="0,30 60,30 80,10 100,50 120,30 180,30 200,5 220,55 240,30 600,30"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-ekg-draw"
              style={{ strokeDasharray: 900, strokeDashoffset: 900 }}
            />
          </svg>
          <h1
            className={`${bebasNeue.className} animate-hero-reveal [animation-delay:100ms] text-4xl sm:text-5xl leading-none max-w-2xl`}
            style={{ color: "#F5F3EE", letterSpacing: "1px" }}
          >
            Tu plataforma de entrenamiento personal
          </h1>
          <p
            className="animate-hero-reveal [animation-delay:200ms] text-lg max-w-xl leading-relaxed"
            style={{ color: "rgba(245,243,238,0.65)", fontFamily: "var(--font-oswald)" }}
          >
            Gestioná a tus alumnos, asigná rutinas, revisá videos y seguí el progreso de cada uno —
            todo desde un solo lugar.
          </p>
          <div className="animate-hero-reveal [animation-delay:300ms] flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <Link
              href="/register"
              className="btn-glow-hover flex-1 inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold"
              style={{ background: "var(--accent)", color: "#14121B" }}
            >
              Unirme a la beta gratuita
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>
          <p className="animate-hero-reveal [animation-delay:500ms] text-xs" style={{ color: "rgba(245,243,238,0.45)" }}>Acceso completo, gratis durante la beta. Sin tarjeta, sin compromiso.</p>
        </div>
      </section>

      {/* ── App mockup ── */}
      <section className="px-6 pb-16 flex justify-center" style={{ background: "#100E18" }}>
        <div
          className="w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          {/* Window chrome */}
          <div
            className="px-5 py-4 flex items-center gap-2"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
          >
            <div className="h-3 w-3 rounded-full bg-red-500/70" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/70" />
            <div className="h-3 w-3 rounded-full bg-green-500/70" />
            <span className="ml-3 text-xs text-white/30 font-mono">trackfitpro.app/dashboard</span>
          </div>
          <div className="p-6 grid grid-cols-2 gap-3">
            {[
              { emoji: "👥", label: "8 alumnos activos", sub: "2 entrenaron hoy", color: "rgba(83,74,183,0.3)" },
              { emoji: "📋", label: "14 sesiones esta semana", sub: "Asignadas", color: "rgba(5,150,105,0.3)" },
              { emoji: "💬", label: "3 mensajes", sub: "Sin leer", color: "rgba(239,68,68,0.3)" },
              { emoji: "🎬", label: "2 videos", sub: "Para revisar", color: "rgba(245,158,11,0.3)" },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl p-4 flex flex-col gap-1"
                style={{ background: card.color, border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <span className="text-2xl">{card.emoji}</span>
                <p className="text-white font-bold text-sm">{card.label}</p>
                <p className="text-white/50 text-xs">{card.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Por qué TrackFit Pro ── */}
      <section className="px-6 pb-20" style={{ background: "#0D0C14" }}>
        <div className="max-w-4xl mx-auto">
          <h2
            className="text-2xl font-black text-center mb-10"
            style={{ letterSpacing: "-0.5px", color: "#F5F3EE" }}
          >
            Por qué TrackFit Pro
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                emoji: "💳",
                title: "Cobrás en pesos, sin sorpresas",
                desc: "Vía Mercado Pago, sin conversión de dólares ni comisiones raras. El precio que ves es el que pagás, todos los meses.",
              },
              {
                emoji: "📦",
                title: "Todo incluido, sin letra chica",
                desc: "Ninguna función clave queda trabada detrás de un plan superior o un cobro extra. Lo que arrancás usando es lo que seguís teniendo.",
              },
              {
                emoji: "🇦🇷",
                title: "En español de Argentina, de verdad",
                desc: "No es una traducción — series, repeticiones y descanso, como los decís vos.",
              },
              {
                emoji: "📊",
                title: "Tu historial de cargas, siempre a mano",
                desc: "Cada serie, cada peso, cada progreso — ordenado y estable, sin que la app se cierre sola.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl p-6 flex flex-col gap-3"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div
                  className="h-12 w-12 rounded-full flex items-center justify-center text-2xl"
                  style={{ background: "#534AB7" }}
                  aria-hidden="true"
                >
                  {item.emoji}
                </div>
                <p className="font-bold text-base" style={{ color: "#F5F3EE" }}>{item.title}</p>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(245,243,238,0.6)" }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="px-6 pb-20" style={{ background: "#100E18" }}>
        <div className="max-w-4xl mx-auto">
          <h2
            className="text-2xl font-black text-center mb-10"
            style={{ letterSpacing: "-0.5px", color: "#F5F3EE" }}
          >
            Todo lo que necesitás como entrenador
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                ),
                title: "Rutinas inteligentes",
                desc: "Creá plantillas, asignalas con calendario automático y hacé seguimiento semana a semana.",
              },
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M3 3v18h18" /><path d="M7 16l4-4 4 4 4-7" />
                  </svg>
                ),
                title: "Progreso en tiempo real",
                desc: "Tus alumnos registran sus cargas y vos ves el historial de peso, RPE y volumen.",
              },
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                  </svg>
                ),
                title: "Corrección de videos",
                desc: "Los alumnos suben videos de sus ejercicios y vos los revisás con comentarios.",
              },
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                ),
                title: "Chat integrado",
                desc: "Mensajes directos con cada alumno. Notificaciones push para no perder nada.",
              },
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                ),
                title: "Agenda visual",
                desc: "Ves todas las rutinas programadas de tus alumnos en los próximos 14 días.",
              },
              {
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#534AB7" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                    <path d="M12 6.5a1 1 0 110-2 1 1 0 010 2z" fill="#534AB7"/><path d="M6.5 17.5l3-8 3 5 2-3 3 6" /><rect x="3" y="3" width="18" height="18" rx="2" />
                  </svg>
                ),
                title: "Biblioteca de ejercicios",
                desc: "Armá tu propia biblioteca con links de YouTube y notas técnicas para cada movimiento.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="feature-card rounded-2xl p-5 flex flex-col gap-3"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(83,74,183,0.20)" }}
                >
                  {f.icon}
                </div>
                <p className="font-bold" style={{ color: "#F5F3EE" }}>{f.title}</p>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(245,243,238,0.6)" }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Cómo funciona ── */}
      <section className="px-6 pb-20" style={{ background: "#0D0C14" }}>
        <div className="max-w-4xl mx-auto">
          <h2
            className="text-2xl font-black text-center mb-10"
            style={{ letterSpacing: "-0.5px", color: "#F5F3EE" }}
          >
            Cómo funciona
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-8 sm:gap-0">
            {/* Entrenador — bloque primario */}
            <div className="sm:col-span-3 sm:pr-8">
              <h3 className="font-bold mb-6" style={{ color: "#F5F3EE" }}>Para vos, entrenador</h3>
              <ol className="flex flex-col">
                {[
                  {
                    title: "Armá tu rutina",
                    desc: "Elegí ejercicios de una biblioteca con más de 200 ejercicios y video demostrativo, definí series por repeticiones o por tiempo, y armá el plan semanal completo de cada alumno.",
                  },
                  {
                    title: "Asignala con un click",
                    desc: "Se agenda sola en el calendario del alumno, sin ida y vuelta por chat.",
                  },
                  {
                    title: "Controlá la carga real",
                    desc: "Cada serie que tu alumno completa (peso, reps o tiempo) queda registrada automáticamente en su historial de carga — nada se pierde en un cuaderno o en el celular del alumno.",
                  },
                  {
                    title: "Seguí la evolución",
                    desc: "Mirá el progreso, los videos y los mensajes de todos tus alumnos, y cómo fue evolucionando cada uno, desde un solo panel.",
                  },
                ].map((step, i, arr) => (
                  <li key={step.title} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <span
                        className="h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                        style={{ background: "#534AB7" }}
                      >
                        {i + 1}
                      </span>
                      {i < arr.length - 1 && (
                        <span className="w-px flex-1 my-1" style={{ background: "rgba(139,127,255,0.35)" }} />
                      )}
                    </div>
                    <div className={i < arr.length - 1 ? "pb-6" : ""}>
                      <p className="font-bold" style={{ color: "#F5F3EE" }}>{step.title}</p>
                      <p className="text-sm leading-relaxed mt-1" style={{ color: "rgba(245,243,238,0.6)" }}>{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Alumno — bloque secundario */}
            <div
              className="sm:col-span-2 sm:pl-8 sm:border-l"
              style={{ borderColor: "rgba(255,255,255,0.08)" }}
            >
              <div
                className="rounded-2xl p-5"
                style={{ background: "rgba(83,74,183,0.10)" }}
              >
                <h3 className="font-bold mb-4 text-sm" style={{ color: "#F5F3EE" }}>Para tus alumnos</h3>
                <ol className="flex flex-col gap-4">
                  {[
                    {
                      title: "Recibí tu rutina",
                      desc: "Entrás y ya sabés qué entrenar hoy: series, reps (o segundos, si es isométrico), y con qué peso.",
                    },
                    {
                      title: "Registrá cada serie",
                      desc: "Cargás peso y reps al toque, sin anotarlo aparte.",
                    },
                    {
                      title: "Recibí feedback de tu profe",
                      desc: "Mandá el video que quieras que revise, y respondé por chat directo con él.",
                    },
                  ].map((step, i) => (
                    <li key={step.title} className="flex gap-3">
                      <span
                        className="h-7 w-7 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                        style={{ background: "#534AB7" }}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-bold text-sm" style={{ color: "#F5F3EE" }}>{step.title}</p>
                        <p className="text-sm leading-relaxed mt-0.5" style={{ color: "rgba(245,243,238,0.6)" }}>{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="px-6 pb-20" id="precios" style={{ background: "#100E18" }}>
        <div className="max-w-3xl mx-auto">
          <span
            className="block mx-auto mb-4 w-fit text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full"
            style={{ background: "rgba(83,74,183,0.25)", color: "#B8B2F0", letterSpacing: "0.1em" }}
          >
            Actualmente en beta gratuita · Los planes pagos llegan más adelante
          </span>
          <h2
            className="text-2xl font-black text-center mb-2"
            style={{ letterSpacing: "-0.5px", color: "#F5F3EE" }}
          >
            Planes simples y transparentes
          </h2>
          <p className="text-center text-sm mb-10" style={{ color: "rgba(245,243,238,0.6)" }}>
            Estos son los planes que vendrán cuando termine la beta. Por ahora, acceso completo gratis.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(PLANS).map(([key, plan]) => {
              const popular = key === "pro";
              return (
                <div
                  key={key}
                  className="rounded-2xl p-6 flex flex-col gap-4 relative"
                  style={{
                    background: popular
                      ? "linear-gradient(135deg, #534AB7, #4239A3)"
                      : "rgba(255,255,255,0.05)",
                    border: popular
                      ? "1px solid rgba(139,127,255,0.6)"
                      : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: popular ? "0 0 40px rgba(83,74,183,0.45)" : "none",
                  }}
                >
                  {popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold px-3 py-1 rounded-full bg-white text-purple-700">
                      Más popular
                    </span>
                  )}
                  <div>
                    <p className="font-bold text-lg" style={{ color: popular ? "#fff" : "#F5F3EE" }}>
                      {plan.name}
                    </p>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-3xl font-black" style={{ color: popular ? "#fff" : "#F5F3EE" }}>
                        ${priceFormatter.format(plan.price)}
                      </span>
                      <span className="text-sm" style={{ color: popular ? "rgba(255,255,255,0.7)" : "rgba(245,243,238,0.5)" }}>
                        ARS/mes
                      </span>
                    </div>
                  </div>
                  <ul className="flex flex-col gap-2 flex-1">
                    {[
                      `Hasta ${plan.maxStudents} alumnos`,
                      "Rutinas ilimitadas",
                      "Chat integrado",
                      "Corrección de videos",
                      "Historial de cargas",
                      "Notificaciones push",
                    ].map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2 text-sm"
                        style={{ color: popular ? "rgba(255,255,255,0.9)" : "rgba(245,243,238,0.6)" }}
                      >
                        <svg
                          className="h-4 w-4 flex-shrink-0"
                          style={{ color: popular ? "rgba(255,255,255,0.7)" : "#534AB7" }}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                        {feat}
                      </li>
                    ))}
                  </ul>
                  <div
                    className="mt-2 inline-flex items-center justify-center rounded-xl py-3 text-sm font-bold opacity-70 cursor-default select-none"
                    style={{
                      background: popular ? "rgba(255,255,255,0.15)" : "rgba(83,74,183,0.5)",
                      color: "#fff",
                      border: popular ? "1px solid rgba(255,255,255,0.25)" : "none",
                    }}
                  >
                    Disponible próximamente
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA final ── */}
      <section className="px-6 pb-20" style={{ background: "#0D0C14" }}>
        <div
          className="max-w-xl mx-auto rounded-3xl p-10 text-center flex flex-col gap-4"
          style={{ background: "linear-gradient(135deg, #534AB7, #4239A3)" }}
        >
          <h2 className="text-2xl font-black text-white leading-tight">
            Sumate a la beta gratuita
          </h2>
          <p className="text-white/80 text-sm">
            Probá TrackFit Pro gratis mientras seguimos construyendo. Sin tarjeta, sin compromiso.
          </p>
          <Link
            href="/register"
            className="btn-glow-hover self-center inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold"
            style={{ background: "#fff", color: "#534AB7" }}
          >
            Crear mi cuenta
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="px-6 py-8 text-center" style={{ background: "#100E18", borderTop: "0.5px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center justify-center gap-2 mb-3">
          <div
            className="h-6 w-6 rounded-lg flex items-center justify-center"
            style={{ background: "#534AB7" }}
          >
            <span className="text-white text-[10px] font-black">TF</span>
          </div>
          <span className="font-black text-sm" style={{ color: "#F5F3EE" }}>TrackFit Pro</span>
        </div>
        <p className="text-xs" style={{ color: "rgba(245,243,238,0.5)" }}>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-semibold hover:underline" style={{ color: "#8B7FFF" }}>
            Iniciá sesión
          </Link>
        </p>
      </footer>
    </div>
  );
}
