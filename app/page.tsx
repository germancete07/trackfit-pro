import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import { Bebas_Neue } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PLANS } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import homeShot from "@/public/landing/inicio.png";
import progressShot from "@/public/landing/progreso.png";
import trainerShot from "@/public/landing/entrenador.png";
import trainerMobileShot from "@/public/landing/entrenador-celular.png";
import trainingShot from "@/public/landing/entrenar.png";

/*
 * Landing siempre oscura: colores explícitos a propósito, sin .dark ni los
 * tokens del dashboard (ver CLAUDE.md). Las capturas son pantallas reales de la
 * app con datos de ejemplo.
 */
const bebasNeue = Bebas_Neue({ weight: "400", subsets: ["latin", "latin-ext"] });
const priceFormatter = new Intl.NumberFormat("es-AR");
const APP_URL = process.env.NEXT_PUBLIC_APP_URL;
/**
 * El alta libre ya está implementada con verificación de email
 * (`registerStudentAction`). Este flag sigue existiendo para poder encenderla
 * y apagarla sin deployar: ponelo en "open" cuando quieras abrirla al público.
 */
const SELF_SIGNUP_OPEN = process.env.NEXT_PUBLIC_SELF_SIGNUP === "open";

const title = "TrackFit Pro: entrená con un plan y medí tu progreso";
const description =
  "Rutinas, registro de cada serie y progreso en un solo lugar. Para quienes entrenan por su cuenta y para entrenadores que siguen a sus alumnos.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", ...(APP_URL ? { url: APP_URL } : {}) },
};

const heading = `${bebasNeue.className} tracking-wide text-[#F4F3F8]`;
const primaryCta =
  "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#6A5CF0] px-6 text-base font-bold text-white transition-colors hover:bg-[#5E50E3]";
const secondaryCta =
  "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 px-6 text-base font-bold text-[#F4F3F8] transition-colors hover:border-white/40";

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-[#0D0C14] text-[#A9A6B8]" style={{ colorScheme: "dark" }}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0D0C14]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <span className="flex items-center gap-2.5 font-bold text-[#F4F3F8]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6A5CF0] text-xs font-black text-white" aria-hidden>TF</span>
            <span className="hidden min-[400px]:inline">TrackFit Pro</span>
          </span>
          <nav aria-label="Acceso" className="flex items-center gap-1 sm:gap-3">
            <a href="#precios" className="hidden min-h-11 items-center px-3 text-sm font-semibold hover:text-[#F4F3F8] sm:flex">Planes</a>
            <Link href="/login" className="flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-semibold hover:text-[#F4F3F8]">Iniciar sesión</Link>
            <Link href="/register" className="flex min-h-11 items-center whitespace-nowrap rounded-xl bg-[#6A5CF0] px-4 text-sm font-bold text-white hover:bg-[#5E50E3]">
              Soy entrenador
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* ── Propuesta ── */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 overflow-hidden px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:pb-24 lg:pt-20">
          <div className="flex flex-col gap-6">
            <h1 className={`${heading} animate-hero-reveal text-6xl leading-[0.95] sm:text-7xl lg:text-8xl`}>
              Entrená con un plan. Medí cada serie.
            </h1>
            <p className="animate-hero-reveal max-w-xl text-lg leading-relaxed [animation-delay:100ms]">
              Seguís tu rutina, cargás peso y repeticiones en segundos y ves si estás progresando. Por tu cuenta o con tu entrenador.
            </p>
            <div className="animate-hero-reveal flex flex-col gap-3 [animation-delay:200ms] sm:flex-row sm:flex-wrap">
              <SelfSignupCta className={primaryCta} />
              <Link href="/register" className={SELF_SIGNUP_OPEN ? secondaryCta : primaryCta}>
                Crear cuenta de entrenador <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <p className="text-sm">Gratis durante la beta. Sin tarjeta.</p>
          </div>

          <div className="relative mx-auto flex w-full max-w-md justify-center lg:max-w-none">
            <Phone src={trainingShot} alt="Registro de una serie de press de banca con la marca anterior y el descanso en curso" priority
              className="relative z-10 w-60 sm:w-72" />
            <Phone src={homeShot} alt="Pantalla de inicio con el entrenamiento de hoy" priority
              className="absolute right-0 top-10 hidden w-56 opacity-60 sm:block lg:right-2 lg:w-60" />
          </div>
        </section>

        {/* ── Quien entrena ── */}
        <section className="border-t border-white/10 bg-[#100E18]" aria-labelledby="entrenas">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div className="order-2 flex justify-center lg:order-1">
              <Phone src={progressShot} alt="Panel de progreso con volumen semanal, constancia y récords" className="w-60 sm:w-72" />
            </div>
            <div className="order-1 flex flex-col gap-6 lg:order-2">
              <h2 id="entrenas" className={`${heading} text-5xl leading-none sm:text-6xl`}>Si entrenás por tu cuenta</h2>
              <p className="max-w-lg text-lg leading-relaxed">
                Elegís una rutina según tu objetivo, tus días y lo que tenés a mano. La app te dice qué toca hoy y qué levantaste la última vez.
              </p>
              <FeatureList items={[
                ["Cargás rápido", "Un toque copia tu marca anterior. El descanso arranca solo al tildar la serie."],
                ["No perdés nada", "Si se corta internet en el gimnasio, se guarda en el celular y se envía al volver la señal."],
                ["Ves si avanzás", "Volumen, constancia y récords por peso, repeticiones o tiempo."],
                ["Tu historial es tuyo", "Si después sumás un entrenador, seguís con todo lo que registraste."],
              ]} />
              <div className="flex"><SelfSignupCta className={primaryCta} /></div>
            </div>
          </div>
        </section>

        {/* ── Entrenadores ── */}
        <section className="border-t border-white/10" aria-labelledby="entrenador">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-16 sm:px-6 lg:py-24">
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
              <div className="flex flex-col gap-6">
                <h2 id="entrenador" className={`${heading} text-5xl leading-none sm:text-6xl`}>Si entrenás a otros</h2>
                <p className="max-w-lg text-lg leading-relaxed">
                  Armás rutinas, las asignás al calendario y ves lo que cada alumno hizo de verdad, serie por serie.
                </p>
                <div>
                  <Link href="/register" className={primaryCta}>
                    Crear cuenta de entrenador <ArrowRight className="h-5 w-5" aria-hidden />
                  </Link>
                </div>
              </div>
              <FeatureList items={[
                ["Rutinas y calendario", "Plantillas con series por repeticiones o por tiempo, superseries y semanas de descarga."],
                ["Corrección de videos", "El alumno sube su ejecución y vos respondés sobre ese ejercicio."],
                ["Chat y notificaciones", "Te enterás cuando alguien entrena, reprograma o termina un ciclo."],
                ["Cobro en pesos", "Suscripción por Mercado Pago, sin conversión de dólares."],
              ]} />
            </div>
            <Image
              src={trainerShot}
              alt="Panel del entrenador con el estado de sus alumnos en el día"
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="hidden h-auto w-full rounded-xl border border-white/15 sm:block"
            />
            <div className="flex justify-center sm:hidden">
              <Phone src={trainerMobileShot} alt="Panel del entrenador en el celular" className="w-60" />
            </div>
          </div>
        </section>

        {/* ── Planes ── */}
        <section id="precios" className="scroll-mt-16 border-t border-white/10 bg-[#100E18]" aria-labelledby="planes">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
            <h2 id="planes" className={`${heading} text-5xl leading-none sm:text-6xl`}>Planes para entrenadores</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed">
              Hoy el acceso es completo y gratis por la beta. Estos son los planes que vienen después. Todos incluyen lo mismo: cambia la cantidad de alumnos.
            </p>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {Object.entries(PLANS).map(([key, plan]) => (
                <div key={key} className={`flex flex-col gap-4 rounded-2xl border bg-[#15131F] p-6 ${key === "pro" ? "border-[#8B7FFF]" : "border-white/10"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#F4F3F8]">{plan.name}</h3>
                    {key === "pro" && <span className="rounded-lg bg-[#8B7FFF]/15 px-2 py-1 text-xs font-bold text-[#8B7FFF]">Recomendado</span>}
                  </div>
                  <p className="tabular-nums">
                    <span className="text-3xl font-bold text-[#F4F3F8]">${priceFormatter.format(plan.price)}</span> por mes
                  </p>
                  <ul className="flex flex-col gap-2 text-sm">
                    {[`Hasta ${plan.maxStudents} alumnos`, "Rutinas ilimitadas", "Chat, videos y notificaciones", "Historial completo de cargas"].map(f => (
                      <li key={f} className="flex items-center gap-2">
                        <Check className="h-4 w-4 flex-shrink-0 text-[#3DD68C]" aria-hidden /> {f}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto pt-2 text-sm font-semibold text-[#F4F3F8]">Disponible al terminar la beta</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm">Precios en pesos argentinos. Entrenar por tu cuenta es gratis.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-8 text-sm sm:flex-row sm:px-6">
          <span className="font-bold text-[#F4F3F8]">TrackFit Pro</span>
          <span>
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-[#8B7FFF] hover:underline">Iniciá sesión</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

function SelfSignupCta({ className }: { className: string }) {
  if (SELF_SIGNUP_OPEN) {
    return (
      <Link href="/register?tipo=alumno" className={className}>
        Entrenar gratis <ArrowRight className="h-5 w-5" aria-hidden />
      </Link>
    );
  }
  return (
    <span className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-xl border border-dashed border-white/25 px-5 text-sm font-semibold text-[#F4F3F8]">
      Entrenar por tu cuenta: muy pronto
    </span>
  );
}

function FeatureList({ items }: { items: [string, string][] }) {
  return (
    <dl className="divide-y divide-white/10 border-y border-white/10">
      {items.map(([name, text]) => (
        <div key={name} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className="font-semibold text-[#F4F3F8]">{name}</dt>
          <dd className="leading-relaxed">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Phone({ src, alt, className, priority }: { src: typeof homeShot; alt: string; className: string; priority?: boolean }) {
  return (
    <div className={className}>
      <div className="overflow-hidden rounded-[2rem] border-4 border-[#2A2836] bg-[#0D0C14] shadow-2xl shadow-black/50">
        <Image src={src} alt={alt} sizes="288px" priority={priority} className="h-auto w-full" />
      </div>
    </div>
  );
}
