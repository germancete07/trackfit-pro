"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { registerStudentAction, registerTrainerAction } from "./actions";

export type RegisterMode = "trainer" | "student";

const ACCENT = "#534AB7";

const fieldStyle = {
  background: "rgba(0,0,0,0.04)",
  border: "0.5px solid rgba(0,0,0,0.1)",
} as const;

const fieldClass =
  "w-full rounded-xl px-4 py-3 text-sm text-gray-900 outline-none transition-all";

function Field({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  minLength,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder: string;
  autoComplete?: string;
  minLength?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-xs font-bold text-gray-500 uppercase tracking-wide">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={fieldClass}
        style={fieldStyle}
        onFocus={e => (e.target.style.border = `0.5px solid ${ACCENT}`)}
        onBlur={e => (e.target.style.border = "0.5px solid rgba(0,0,0,0.1)")}
      />
    </div>
  );
}

export function RegisterForm({
  initialMode,
  selfSignupOpen,
}: {
  initialMode: RegisterMode;
  selfSignupOpen: boolean;
}) {
  const [mode, setMode] = useState<RegisterMode>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isStudent = mode === "student";

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      // La acción del entrenador termina en redirect(), así que no vuelve nada
      // cuando sale bien; la del alumno sí, porque se queda mostrando el aviso.
      const result = isStudent
        ? await registerStudentAction(formData)
        : await registerTrainerAction(formData);
      if (result && "error" in result && result.error) setError(result.error);
      else if (result && "ok" in result && result.ok) setSent(result.message);
    });
  }

  function pick(next: RegisterMode) {
    setMode(next);
    setError(null);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: "rgba(83,74,183,0.1)" }}
        >
          <MailCheck className="h-7 w-7" style={{ color: ACCENT }} aria-hidden />
        </div>
        <h1 className="text-xl font-black text-gray-900">Revisá tu mail</h1>
        <p className="text-sm leading-relaxed text-gray-600">{sent}</p>
        <Link
          href="/login"
          className="text-sm font-semibold hover:underline"
          style={{ color: ACCENT }}
        >
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <>
      {selfSignupOpen && (
        <div
          className="mb-6 grid grid-cols-2 gap-1 rounded-2xl p-1"
          role="tablist"
          aria-label="Tipo de cuenta"
          style={{ background: "rgba(0,0,0,0.05)" }}
        >
          {([
            ["student", "Entreno solo"],
            ["trainer", "Soy entrenador"],
          ] as const).map(([value, label]) => {
            const active = mode === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => pick(value)}
                className="min-h-11 rounded-xl px-3 text-sm font-bold transition-all"
                style={
                  active
                    ? { background: "#fff", color: ACCENT, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }
                    : { color: "#6b7280" }
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-900" style={{ letterSpacing: "-0.5px" }}>
          {isStudent ? "Entrená gratis" : "Crear cuenta gratis"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {isStudent
            ? "Elegí una rutina y registrá cada serie."
            : "14 días de prueba · Sin tarjeta de crédito"}
        </p>
      </div>

      {/* key fuerza inputs nuevos al cambiar de modo: si no, el navegador deja
          pegado lo que se había tipeado en el formulario anterior. */}
      <form key={mode} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Nombre completo" name="full_name" placeholder="Juan García" autoComplete="name" />
        {!isStudent && (
          <Field label="Nombre de tu espacio / gym" name="space_name" placeholder="FitZone Training" />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          placeholder="juan@ejemplo.com"
          autoComplete="email"
        />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          minLength={8}
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl px-4 py-3 text-sm text-red-700"
            style={{ background: "rgba(239,68,68,0.08)", border: "0.5px solid rgba(239,68,68,0.2)" }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="min-h-12 w-full rounded-xl py-3.5 text-sm font-bold text-white transition-all hover:shadow-lg disabled:opacity-60"
          style={{ background: "linear-gradient(135deg, #534AB7, #4239A3)" }}
        >
          {isPending
            ? "Creando cuenta..."
            : isStudent
              ? "Crear mi cuenta"
              : "Crear cuenta gratis"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-gray-400">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className="font-semibold hover:underline" style={{ color: ACCENT }}>
          Iniciá sesión
        </Link>
      </p>
    </>
  );
}
