import { notFound, redirect } from "next/navigation";
import { HistoryView } from "@/components/progress/HistoryView";
import { createClient } from "@/lib/supabase/server";

export default async function StudentHistoryPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: student } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", params.id)
    .eq("trainer_id", user.id)
    .single();
  if (!student) notFound();

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <div>
        <h1 className="text-2xl font-bold text-ink">Historial de carga</h1>
        <p className="text-sm text-ink-muted">{student.full_name} · últimas 8 semanas</p>
      </div>
      <HistoryView studentId={params.id} emptyText={`${student.full_name} todavía no registró actividad.`} />
    </div>
  );
}
