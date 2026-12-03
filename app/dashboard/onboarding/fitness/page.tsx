import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FitnessOnboarding } from "@/components/student/FitnessOnboarding";

export const metadata = { title: "Armemos tu plan · TrackFit Pro" };

/**
 * Onboarding del alumno independiente. Sólo para quien no tiene entrenador: al
 * que sí tiene, la rutina se la arma él, así que preguntarle esto no sirve.
 *
 * Si ya lo completó, se sale: el perfil se edita desde Mi perfil, no repitiendo
 * el wizard.
 */
export default async function FitnessOnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, trainer_id, full_name, fitness_onboarded_at")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");
  if (profile.role !== "student" || profile.trainer_id) redirect("/dashboard");
  if (profile.fitness_onboarded_at) redirect("/dashboard");

  return <FitnessOnboarding firstName={profile.full_name?.split(" ")[0] ?? ""} />;
}
