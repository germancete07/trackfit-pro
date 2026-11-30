/**
 * Shared pure helpers for generating routine assignment sessions.
 * No Supabase imports — safe to use from any server action.
 */

function getMondayUTC(dateStr: string): Date {
  const d = new Date(dateStr + "T12:00:00Z");
  const dow = d.getUTCDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
}

export function toDateStr(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export interface SessionSlot {
  date: string;
  isDeload: boolean;
  cycleDay: number;
  /** Which routine day to use (1-based, cycles through all days) */
  routineDayNumber: number;
}

/**
 * Compute all session dates for a routine assignment.
 * @param numDays Total number of routine days to cycle through (default 1)
 */
export function buildSessionSlots(
  startDate: string,
  trainingDays: number[],
  totalWeeks: number,
  deloadEveryWeeks: number | null,
  numDays: number = 1
): SessionSlot[] {
  const startTs = new Date(startDate + "T12:00:00Z");
  const monday = getMondayUTC(startDate);
  const sortedDays = [...trainingDays].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
  const slots: SessionSlot[] = [];
  let cycleDay = 1;

  for (let w = 0; w < totalWeeks; w++) {
    // Require >= 2 to prevent deloadEveryWeeks=1 marking every week as deload
    const isDeload = deloadEveryWeeks && deloadEveryWeeks >= 2 ? (w + 1) % deloadEveryWeeks === 0 : false;
    for (const dow of sortedDays) {
      const offset = dow === 0 ? 6 : dow - 1;
      const sessionDate = new Date(monday);
      sessionDate.setUTCDate(monday.getUTCDate() + w * 7 + offset);
      if (sessionDate >= startTs) {
        const routineDayNumber = numDays <= 1 ? 1 : ((cycleDay - 1) % numDays) + 1;
        slots.push({ date: toDateStr(sessionDate), isDeload, cycleDay, routineDayNumber });
        cycleDay++;
      }
    }
  }
  return slots;
}

export type RoutineDayInfo = { id: string; day_number: number; name: string };

/**
 * `trainerId` es null cuando el alumno se autoasigna una rutina oficial de la
 * biblioteca: esas sesiones no tienen entrenador (v40). Las policies
 * `sessions_self_insert` y `assignments_self_insert` sólo dejan insertar con
 * trainer_id NULL, así que el null acá no es un caso raro sino el del
 * alumno independiente.
 */
export function buildSessionRows(
  trainerId: string | null,
  studentId: string,
  templateName: string,
  assignmentId: string,
  slots: SessionSlot[],
  daysInfo: RoutineDayInfo[] = []
): object[] {
  return slots.map(s => {
    const dayInfo = daysInfo.find(d => d.day_number === s.routineDayNumber);
    return {
      trainer_id: trainerId,
      student_id: studentId,
      name: templateName,
      scheduled_date: s.date,
      status: "pending",
      assignment_id: assignmentId,
      cycle_day: s.cycleDay,
      is_deload: s.isDeload,
      routine_day_id: dayInfo?.id ?? null,
      routine_day_number: s.routineDayNumber,
      routine_day_name: dayInfo?.name ?? null,
    };
  });
}

export type DbExercise = {
  routine_day_id?: string | null;
  name: string; sets: number; reps: string;
  target_reps?: number[] | null;
  measure_type?: "reps" | "time";
  target_seconds?: number[] | null;
  rest_seconds: number | null; youtube_url: string | null;
  technical_note: string | null; sort_order: number;
  superset_group: string | null;
  library_exercise_id?: string | null;
};

export type RoutineDayWithExercises = {
  /** DB id of the routine_day row */
  day_id: string;
  day_number: number;
  exercises: DbExercise[];
};

/**
 * Build exercise rows for the newly created sessions.
 * Each session gets only the exercises belonging to its routine day.
 * Looks up by day_number (from session.routineDayNumber).
 */
export function buildExerciseRows(
  sessions: { id: string; routineDayNumber: number }[],
  dayExercises: RoutineDayWithExercises[]
): object[] {
  return sessions.flatMap(session => {
    const dayEx = dayExercises.find(d => d.day_number === session.routineDayNumber);
    if (!dayEx || dayEx.exercises.length === 0) return [];
    return dayEx.exercises.map(ex => ({
      session_id: session.id,
      name: ex.name,
      sets: ex.sets,
      reps: ex.reps,
      target_reps: ex.target_reps ?? null,
      measure_type: ex.measure_type ?? "reps",
      target_seconds: ex.target_seconds ?? null,
      rest_seconds: ex.rest_seconds,
      youtube_url: ex.youtube_url,
      technical_note: ex.technical_note,
      sort_order: ex.sort_order,
      superset_group: ex.superset_group || null,
      library_exercise_id: ex.library_exercise_id ?? null,
    }));
  });
}
