import { redirect } from "next/navigation";
import { HistoryView } from "@/components/progress/HistoryView";
import { createClient } from "@/lib/supabase/server";

export default async function MyHistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <div>
        <h1 className="text-2xl font-bold text-ink">Historial</h1>
        <p className="text-sm text-ink-muted">Últimas 8 semanas</p>
      </div>
      <HistoryView studentId={user.id} emptyText="Todavía no registraste actividad." />
    </div>
  );
}
