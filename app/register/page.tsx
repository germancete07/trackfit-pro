import Link from "next/link";
import { RegisterForm, type RegisterMode } from "./RegisterForm";

/**
 * El alta libre de alumnos se enciende con NEXT_PUBLIC_SELF_SIGNUP=open.
 * Apagada, la página se comporta igual que antes: sólo entrenadores.
 */
const SELF_SIGNUP_OPEN = process.env.NEXT_PUBLIC_SELF_SIGNUP === "open";

export default function RegisterPage({
  searchParams,
}: {
  searchParams: { tipo?: string };
}) {
  const initialMode: RegisterMode =
    SELF_SIGNUP_OPEN && searchParams.tipo === "alumno" ? "student" : "trainer";

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12"
      style={{
        background: "linear-gradient(135deg, #F5F3EE 0%, #DDD9D0 50%, #C4BFB4 100%)",
        colorScheme: "light",
      }}
    >
      <Link href="/" className="flex items-center gap-2.5 mb-8">
        <div
          className="h-10 w-10 rounded-2xl flex items-center justify-center shadow-md"
          style={{ background: "#534AB7" }}
        >
          <span className="text-white text-sm font-black">TF</span>
        </div>
        <span className="font-black text-gray-900 text-xl tracking-tight">TrackFit Pro</span>
      </Link>
      <p className="text-sm text-gray-500 -mt-4 mb-2 text-center">
        {SELF_SIGNUP_OPEN
          ? "Entrená con un plan y medí tu progreso"
          : "La plataforma de seguimiento para entrenadores personales"}
      </p>

      <div
        className="w-full max-w-sm rounded-3xl p-8 shadow-xl"
        style={{
          background: "rgba(255,255,255,0.9)",
          border: "0.5px solid rgba(0,0,0,0.07)",
          backdropFilter: "blur(12px)",
        }}
      >
        <RegisterForm initialMode={initialMode} selfSignupOpen={SELF_SIGNUP_OPEN} />
      </div>

      <p className="text-xs text-gray-400 mt-6 text-center max-w-xs">
        Al registrarte aceptás los términos de uso.
      </p>

      {!SELF_SIGNUP_OPEN && (
        <div
          className="mt-4 w-full max-w-sm rounded-2xl px-4 py-3 text-center"
          style={{ background: "rgba(83,74,183,0.08)", border: "0.5px solid rgba(83,74,183,0.2)" }}
        >
          <p className="text-xs text-gray-600 leading-relaxed">
            <span className="font-bold" style={{ color: "#534AB7" }}>¿Sos alumno?</span>{" "}
            Esta plataforma es solo para entrenadores. Si sos alumno, pedile el link de acceso a tu
            entrenador — él te enviará una invitación por email.
          </p>
        </div>
      )}
    </div>
  );
}
