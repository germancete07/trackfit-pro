import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProgressView } from "@/components/student/ProgressView";
import { Button } from "@/components/ui/Button";
import { fetchProgress } from "@/lib/progressData";
import { createClient } from "@/lib/supabase/server";

export default async function StudentProgressPage({ params }: { params: { id: string } }) {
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
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/students/${params.id}`}>
          <Button variant="ghost" size="sm">Volver</Button>
        </Link>
        <h1 className="truncate text-lg font-bold text-ink">{student.full_name}</h1>
      </div>
      <ProgressView data={await fetchProgress(supabase, params.id)} />
    </div>
  );
}
