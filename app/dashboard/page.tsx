import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TrainerDashboard } from "@/components/trainer/TrainerDashboard";
import { StudentDashboard } from "@/components/student/StudentDashboard";
import { addDays, APP_TIME_ZONE, dayOfWeek, mondayOf, todayAR } from "@/lib/dates";
import { lastWeeks, performedSets, setsVolume, weeklySessions, weekStreak } from "@/lib/metrics";
import { fetchLogs } from "@/lib/progressData";

const todayStr = todayAR;

function daysAgoStr(n: number) {
  return addDays(todayAR(), -n);
}

function weekStartStr() {
  return mondayOf(todayAR());
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("*").eq("id", user.id).single();
  if (!profile) redirect("/login");

  const today = todayStr();
  const todayDow = dayOfWeek(today);

  // ─── Trainer ─────────────────────────────────────────────────────────────
  if (profile.role === "trainer") {
    const weekStart = weekStartStr();
    const threeDaysAgo = daysAgoStr(3);

    const [
      { data: students },
      { data: todaySessions },
      { count: unreadMessages },
      { count: weeklyCompleted },
      { count: pendingCorrections },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .eq("trainer_id", user.id)
        .eq("archived", false)
        .order("full_name"),
      supabase
        .from("sessions")
        .select("student_id, status, name, completed_at")
        .eq("trainer_id", user.id)
        .eq("scheduled_date", today),
      supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("trainer_id", user.id)
        .eq("read", false)
        .neq("sender_id", user.id),
      supabase
        .from("sessions")
        .select("id", { count: "exact", head: true })
        .eq("trainer_id", user.id)
        .eq("status", "completed")
        .gte("scheduled_date", weekStart),
      supabase
        .from("video_corrections")
        .select("id", { count: "exact", head: true })
        .eq("trainer_id", user.id)
        .eq("status", "pending"),
    ]);

    const studentIds = (students ?? []).map(s => s.id);

    const [{ data: allTrainingDays }, { data: recentSessions }] =
      studentIds.length > 0
        ? await Promise.all([
            supabase
              .from("training_days")
              .select("student_id, day_of_week")
              .in("student_id", studentIds),
            supabase
              .from("sessions")
              .select("student_id, scheduled_date")
              .eq("trainer_id", user.id)
              .eq("status", "completed")
              .gte("scheduled_date", threeDaysAgo)
              .in("student_id", studentIds),
          ])
        : [{ data: [] }, { data: [] }];

    // trained today map: student_id → { name, time }
    const trainedTodayMap = new Map<string, { name: string; time: string | null }>();
    for (const s of todaySessions ?? []) {
      if (s.status === "completed") {
        const time = s.completed_at
          ? new Date(s.completed_at).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: APP_TIME_ZONE })
          : null;
        trainedTodayMap.set(s.student_id, { name: s.name, time });
      }
    }

    // training days per student
    const trainingDaysMap = new Map<string, Set<number>>();
    for (const row of allTrainingDays ?? []) {
      if (!trainingDaysMap.has(row.student_id)) trainingDaysMap.set(row.student_id, new Set());
      trainingDaysMap.get(row.student_id)!.add(row.day_of_week);
    }

    // last trained date within 3-day window per student
    const lastTrainedMap = new Map<string, string>();
    for (const row of recentSessions ?? []) {
      const existing = lastTrainedMap.get(row.student_id);
      if (!existing || row.scheduled_date > existing) {
        lastTrainedMap.set(row.student_id, row.scheduled_date);
      }
    }

    const studentsWithStatus = (students ?? []).map(s => {
      const trained = trainedTodayMap.get(s.id);
      const trainedToday = !!trained;
      const hasRoutineToday = trainingDaysMap.get(s.id)?.has(todayDow) ?? false;
      const hasTrainingDays = (trainingDaysMap.get(s.id)?.size ?? 0) > 0;
      const lastTrained = lastTrainedMap.get(s.id);

      let daysWithoutTraining: number | null = null;
      if (hasTrainingDays && !trainedToday) {
        if (lastTrained) {
          const diffMs = new Date(today).getTime() - new Date(lastTrained).getTime();
          daysWithoutTraining = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        } else {
          daysWithoutTraining = 99;
        }
      }

      let status: "green" | "yellow" | "gray" | "red";
      if (trainedToday) {
        status = "green";
      } else if (hasRoutineToday) {
        status = "yellow";
      } else if (hasTrainingDays && daysWithoutTraining !== null && daysWithoutTraining > 3) {
        status = "red";
      } else {
        status = "gray";
      }

      return {
        ...s,
        trainedToday,
        todaySessionName: trained?.name ?? null,
        todaySessionTime: trained?.time ?? null,
        status,
        daysWithoutTraining,
        hasRoutineToday,
      };
    });

    return (
      <TrainerDashboard
        profile={profile}
        students={studentsWithStatus}
        stats={{
          unreadMessages: unreadMessages ?? 0,
          weeklyCompleted: weeklyCompleted ?? 0,
          pendingCorrections: pendingCorrections ?? 0,
        }}
        activeStudents={(students ?? []).length}
        showOnboarding={profile.onboarding_completed !== true}
      />
    );
  }

  // ─── Student ─────────────────────────────────────────────────────────────
  const sixDaysAgo = daysAgoStr(6);
  const weekStart = weekStartStr();
  const yearWeeks = lastWeeks(today, 52);

  const [
    { data: todayPending },
    { data: todayCompleted },
    { data: nextSession },
    { data: assignment },
    { data: yearCompleted },
    recentLogs,
  ] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, name, is_deload, routine_day_name, status, exercises(name, sets, sort_order)")
      .eq("student_id", user.id)
      .eq("scheduled_date", today)
      .in("status", ["pending", "active"])
      .maybeSingle(),
    supabase
      .from("sessions")
      .select("id, name, routine_day_name")
      .eq("student_id", user.id)
      .eq("scheduled_date", today)
      .eq("status", "completed")
      .maybeSingle(),
    supabase
      .from("sessions")
      .select("id, name, scheduled_date, routine_day_name")
      .eq("student_id", user.id)
      .eq("status", "pending")
      .gt("scheduled_date", today)
      .order("scheduled_date")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("routine_assignments")
      .select("id, session_templates(name)")
      .eq("student_id", user.id)
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("sessions")
      .select("scheduled_date")
      .eq("student_id", user.id)
      .eq("status", "completed")
      .gte("scheduled_date", yearWeeks[0])
      .lte("scheduled_date", today)
      .limit(1000),
    // La semana empieza el lunes a las 00:00 de Argentina (UTC-3)
    fetchLogs(supabase, user.id, { since: `${weekStart}T03:00:00Z` }),
  ]);

  // Cycle progress
  let cycleProgress: { total: number; completed: number; routineName: string } | null = null;
  if (assignment) {
    const { data: assignSessions } = await supabase
      .from("sessions")
      .select("status")
      .eq("assignment_id", assignment.id);
    if (assignSessions) {
      cycleProgress = {
        total: assignSessions.length,
        completed: assignSessions.filter((s: { status: string }) => s.status === "completed").length,
        routineName: (assignment.session_templates as { name?: string } | null)?.name ?? "Ciclo actual",
      };
    }
  }

  // 7-day streak grid
  const allCompleted = (yearCompleted ?? []).map((s: { scheduled_date: string }) => s.scheduled_date);
  const completedDates = new Set(allCompleted.filter(d => d >= sixDaysAgo));
  const weekStats = {
    sessions: allCompleted.filter(d => d >= weekStart).length,
    volume: Math.round(setsVolume(recentLogs.flatMap(performedSets))),
    streakWeeks: weekStreak(weeklySessions(allCompleted, yearWeeks)),
  };
  const streakDays = Array.from({ length: 7 }, (_, i) => {
    const dateStr = addDays(today, -(6 - i));
    const dow = dayOfWeek(dateStr);
    const labels = ["D", "L", "M", "X", "J", "V", "S"];
    return { date: dateStr, label: labels[dow], trained: completedDates.has(dateStr), isToday: dateStr === today };
  });

  // El alumno sin entrenador pasa primero por el wizard: sin objetivo ni
  // equipamiento no hay nada que recomendarle. El que tiene entrenador no,
  // porque su rutina la arma él.
  if (!profile.trainer_id && !profile.fitness_onboarded_at) {
    redirect("/dashboard/onboarding/fitness");
  }

  // Onboarding — fetch trainer name if needed
  const showOnboarding = !profile.onboarding_completed;
  let trainerName = "Tu entrenador";
  if (showOnboarding && profile.trainer_id) {
    const { data: trainer } = await supabase
      .from("profiles")
      .select("full_name, space_name")
      .eq("id", profile.trainer_id)
      .single();
    trainerName = trainer?.full_name ?? trainer?.space_name ?? "Tu entrenador";
  }

  return (
    <StudentDashboard
      profile={profile}
      todaySession={todayPending ?? null}
      week={weekStats}
      trainedToday={!!todayCompleted}
      trainedTodayName={(todayCompleted?.routine_day_name ?? todayCompleted?.name) ?? null}
      nextSession={nextSession ?? null}
      streakDays={streakDays}
      cycleProgress={cycleProgress}
      showOnboarding={showOnboarding}
      trainerName={trainerName}
    />
  );
}
