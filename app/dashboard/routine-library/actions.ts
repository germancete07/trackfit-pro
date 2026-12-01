"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayAR } from "@/lib/dates";
import {
  buildExerciseRows,
  buildSessionRows,
  buildSessionSlots,
  type DbExercise,
  type RoutineDayWithExercises,
} from "@/lib/assignRoutine";

export type SelfAssignResult = { error: string } | { ok: true; sessions: number };

/**
 * El alumno sin entrenador se asigna una rutina oficial de la biblioteca.
 *
 * Todo se escribe con el cliente del usuario, no con el admin: las policies de
 * v40/v41 (`assignments_self_insert`, `sessions_self_insert`, `exercises_self_all`)
 * ya definen exactamente qué puede hacer un independiente, y pasar por ellas es
 * la garantía de que nadie se asigne algo que no corresponde. Si acá hiciera
 * falta el service role, sería señal de que la policy está mal, no de que haya
 * que saltearla.
 */
export async function selfAssignRoutineAction(data: {
  templateId: string;
  startDate: string;
  trainingDays: number[];
  totalWeeks: number;
}): Promise<SelfAssignResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No autenticado" };

  if (data.trainingDays.length === 0) return { error: "Elegí al menos un día de la semana." };
  if (!data.totalWeeks || data.totalWeeks < 1 || data.totalWeeks > 52) {
    return { error: "La duración tiene que estar entre 1 y 52 semanas." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.startDate)) {
    return { error: "Fecha de inicio inválida." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, trainer_id")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "student") {
    return { error: "Sólo los alumnos pueden asignarse una rutina." };
  }
  if (profile.trainer_id) {
    return { error: "Tenés un entrenador asignado: él te arma la rutina." };
  }

  // Sólo rutinas oficiales publicadas. La policy ya lo filtra, pero chequearlo
  // acá da un mensaje claro en vez de un "no encontrada" ambiguo.
  const [{ data: template }, { data: routineDays }] = await Promise.all([
    supabase
      .from("session_templates")
      .select("id, name, default_weeks, days_per_week")
      .eq("id", data.templateId)
      .eq("is_official", true)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("routine_days")
      .select("id, day_number, name")
      .eq("template_id", data.templateId)
      .order("day_number"),
  ]);

  if (!template) return { error: "Esa rutina no está disponible." };

  const days = routineDays ?? [];
  if (days.length === 0) return { error: "Esa rutina todavía no tiene días cargados." };

  // Los ejercicios se piden aparte, no anidados: el FK routine_day_id de
  // migration_v17 da problemas con la caché de esquema de PostgREST.
  const dayIds = days.map(d => d.id);
  const { data: rawExercises } = await supabase
    .from("template_exercises")
    .select(
      "routine_day_id, name, sets, reps, target_reps, measure_type, target_seconds, rest_seconds, youtube_url, technical_note, sort_order, superset_group, library_exercise_id"
    )
    .in("routine_day_id", dayIds)
    .order("sort_order");

  // Una rutina activa por vez: la anterior se cancela junto con sus sesiones
  // futuras, igual que cuando asigna un entrenador.
  const { data: oldAssignment } = await supabase
    .from("routine_assignments")
    .select("id")
    .eq("student_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  let cancelledIds: string[] = [];
  if (oldAssignment) {
    const { data: cancelled } = await supabase
      .from("sessions")
      .update({ status: "cancelled" })
      .eq("assignment_id", oldAssignment.id)
      .in("status", ["pending", "active"])
      .gte("scheduled_date", todayAR())
      .select("id");
    cancelledIds = (cancelled ?? []).map(s => s.id);
    await supabase
      .from("routine_assignments")
      .update({ status: "cancelled" })
      .eq("id", oldAssignment.id);
  }

  // El alumno no tiene policy de DELETE sobre routine_assignments: borrar no
  // afecta ninguna fila y no da error. Por eso se cancela, y se reactiva lo anterior.
  async function rollback(newId: string | null) {
    if (newId) {
      await supabase.from("sessions").delete().eq("assignment_id", newId);
      await supabase.from("routine_assignments").update({ status: "cancelled" }).eq("id", newId);
    }
    if (oldAssignment) {
      await supabase.from("routine_assignments").update({ status: "active" }).eq("id", oldAssignment.id);
      if (cancelledIds.length > 0) {
        await supabase.from("sessions").update({ status: "pending" }).in("id", cancelledIds);
      }
    }
  }

  const { data: assignment, error: aErr } = await supabase
    .from("routine_assignments")
    .insert({
      trainer_id: null,
      student_id: user.id,
      template_id: data.templateId,
      start_date: data.startDate,
      training_days: data.trainingDays,
      total_weeks: data.totalWeeks,
      deload_every_weeks: null,
      status: "active",
    })
    .select("id")
    .single();

  if (aErr || !assignment) {
    console.error("[selfAssign] assignment:", aErr?.message);
    await rollback(null);
    return { error: "No pudimos asignarte la rutina. Probá de nuevo." };
  }

  const slots = buildSessionSlots(
    data.startDate,
    data.trainingDays,
    data.totalWeeks,
    null,
    days.length
  );

  if (slots.length === 0) {
    await rollback(assignment.id);
    return { error: "Con esa fecha y esos días no queda ninguna sesión. Probá otra combinación." };
  }

  const sessionRows = buildSessionRows(null, user.id, template.name, assignment.id, slots, days);
  const { data: inserted, error: sErr } = await supabase
    .from("sessions")
    .insert(sessionRows)
    .select("id, routine_day_number");

  if (sErr || !inserted) {
    console.error("[selfAssign] sessions:", sErr?.message);
    await rollback(assignment.id);
    return { error: "No pudimos crear tus sesiones. Probá de nuevo." };
  }

  const dayExercises: RoutineDayWithExercises[] = days.map(d => ({
    day_id: d.id,
    day_number: d.day_number,
    exercises: (rawExercises ?? []).filter(
      e => (e as { routine_day_id: string | null }).routine_day_id === d.id
    ) as DbExercise[],
  }));

  const exerciseRows = buildExerciseRows(
    inserted.map(s => ({ id: s.id, routineDayNumber: s.routine_day_number as number })),
    dayExercises
  );

  if (exerciseRows.length > 0) {
    const { error: eErr } = await supabase.from("exercises").insert(exerciseRows);
    if (eErr) {
      // Las sesiones sin ejercicios no sirven para nada: se deshace todo.
      console.error("[selfAssign] exercises:", eErr.message);
      await rollback(assignment.id);
      return { error: "No pudimos cargar los ejercicios. Probá de nuevo." };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/my-sessions");
  return { ok: true, sessions: inserted.length };
}
