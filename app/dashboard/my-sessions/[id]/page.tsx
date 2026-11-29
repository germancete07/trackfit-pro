import { notFound, redirect } from "next/navigation";
import { ExerciseLogger } from "@/components/student/ExerciseLogger";
import { fetchLogs } from "@/lib/progressData";
import { createClient } from "@/lib/supabase/server";
import { buildPreviousMarks, type TrainingExercise } from "@/lib/trainingLog";
import type { Session } from "@/lib/types";

export default async function StudentSessionPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: session } = await supabase
    .from("sessions")
    .select("*, exercises(*, exercise_logs(*), exercise_library(youtube_url))")
    .eq("id", params.id)
    .eq("student_id", user.id)
    .single();

  if (!session) notFound();

  const exercises = ((session.exercises ?? []) as TrainingExercise[]).sort((a, b) => a.sort_order - b.sort_order);
  const names = Array.from(new Set(exercises.map(e => e.name)));
  const history = names.length > 0
    ? await fetchLogs(supabase, user.id, { exceptSessionId: params.id, exerciseNames: names })
    : [];

  return (
    <ExerciseLogger
      key={session.id}
      session={session as Session}
      exercises={exercises}
      studentId={user.id}
      routineDayName={session.routine_day_name ?? null}
      previousMarks={buildPreviousMarks(history)}
    />
  );
}
