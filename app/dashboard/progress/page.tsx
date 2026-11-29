import Link from "next/link";
import { redirect } from "next/navigation";
import { ProgressView } from "@/components/student/ProgressView";
import { fetchProgress } from "@/lib/progressData";
import { createClient } from "@/lib/supabase/server";

export default async function ProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (!profile || profile.role !== "student") redirect("/dashboard");

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Progreso</h1>
        <Link href="/dashboard/history" className="flex min-h-11 items-center text-sm font-semibold text-accent">Historial</Link>
      </div>
      <ProgressView data={await fetchProgress(supabase, user.id)} />
    </div>
  );
}
