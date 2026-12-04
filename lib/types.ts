export type Role = "trainer" | "student";

/**
 * Objetivo de entrenamiento. Replica el CHECK de la base
 * (`profiles_fitness_goal_check` y `session_templates_goal_check`, ampliados en
 * v47): si se agrega un valor acá, hay que agregarlo también en el CHECK.
 */
export type TrainingGoal =
  | "hipertrofia" | "fuerza" | "recomposicion" | "resistencia"
  | "descenso_peso" | "salud" | "potencia"; // v47

export const GOAL_LABEL: Record<TrainingGoal, string> = {
  salud: "Salud general",
  descenso_peso: "Descenso de peso",
  recomposicion: "Recomposición",
  hipertrofia: "Hipertrofia",
  fuerza: "Fuerza",
  resistencia: "Resistencia",
  potencia: "Potencia",
};

/** Nivel. Replica `session_templates_level_check` (v41). */
export type TrainingLevel = "beginner" | "intermediate" | "advanced";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  trainer_id: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  training_goal: string | null;
  physical_limitations: string | null;
  start_date: string | null;
  trainer_notes: string | null;
  archived: boolean;
  reminder_hour: number | null;
  space_name: string | null;
  preferred_training_days: number[];
  sex: "male" | "female" | "prefer_not_to_say" | null;
  weight_kg: number | null;
  height_cm: number | null;
  experience_level: TrainingLevel | null;
  // Perfil de onboarding (migration_v42). `fitness_onboarded_at` null = el
  // usuario todavía no completó el wizard.
  fitness_goal: TrainingGoal | null;
  training_days_per_week: number | null;
  session_minutes: number | null;
  available_equipment: string[];
  fitness_onboarded_at: string | null;
  theme_preference: "light" | "dark" | "system" | null;
  onboarding_completed: boolean | null;
  plan: "starter" | "pro" | "elite" | null;
  trial_ends_at: string | null;
  plan_expires_at: string | null;
  mp_preapproval_id: string | null;
  mp_plan_key: string | null;
  is_admin: boolean | null;
  created_at: string;
}

export interface RoutineDay {
  id: string;
  template_id: string;
  day_number: number;
  name: string;
  sort_order: number;
  created_at: string;
  template_exercises?: TemplateExercise[];
}

export interface RoutineCategory {
  id: string;
  trainer_id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface SessionTemplate {
  id: string;
  /** Null en las rutinas oficiales de la biblioteca pública (v40 + v41). */
  trainer_id: string | null;
  name: string;
  description: string | null;
  category_id: string | null;
  training_type: string | null;
  created_at: string;
  // Biblioteca pública de rutinas oficiales (migration_v41).
  // `session_templates_official_check` exige que, si `is_official`, entonces
  // `trainer_id` sea NULL y `slug`, `goal`, `level` y `days_per_week` no lo sean.
  // Sólo se ven con las dos banderas en true (policy `templates_official_read`),
  // y sólo se escriben con service role: no hay policy de escritura, a propósito.
  is_official: boolean;
  is_published: boolean;
  slug: string | null;
  goal: TrainingGoal | null;
  level: TrainingLevel | null;
  days_per_week: number | null;
  duration_minutes: number | null;
  default_weeks: number | null;
  equipment: string[];
  template_exercises?: TemplateExercise[];
  routine_days?: RoutineDay[];
  routine_categories?: RoutineCategory | null;
}

export interface TemplateExercise {
  id: string;
  template_id: string;
  name: string;
  sets: number;
  reps: string;
  target_reps: number[] | null;
  measure_type: "reps" | "time";
  target_seconds: number[] | null;
  rest_seconds: number | null;
  youtube_url: string | null;
  technical_note: string | null;
  sort_order: number;
  superset_group: string | null;
  routine_day_id?: string | null;
  library_exercise_id?: string | null;
}

export interface Message {
  id: string;
  trainer_id: string;
  student_id: string;
  sender_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface TrainingDay {
  id: string;
  student_id: string;
  trainer_id: string;
  day_of_week: number;
  created_at: string;
}

export interface Session {
  id: string;
  trainer_id: string | null;
  student_id: string;
  name: string;
  scheduled_date: string | null;
  notes: string | null;
  /** Nota del alumno para su entrenador (v48). sessions.notes es la inversa. */
  student_note: string | null;
  status: "pending" | "active" | "completed" | "cancelled";
  assignment_id: string | null;
  cycle_day: number | null;
  is_deload: boolean;
  routine_day_id?: string | null;
  routine_day_number?: number | null;
  routine_day_name?: string | null;
  created_at: string;
  // joined
  student?: Profile;
  exercises?: Exercise[];
}

export interface RoutineAssignment {
  id: string;
  trainer_id: string;
  student_id: string;
  template_id: string;
  start_date: string;
  training_days: number[];
  total_weeks: number;
  deload_every_weeks: number | null;
  status: "active" | "completed" | "cancelled";
  created_at: string;
  // joined
  session_templates?: { name: string } | null;
}

export interface Exercise {
  id: string;
  session_id: string;
  name: string;
  sets: number;
  reps: string;
  target_reps: number[] | null;
  measure_type: "reps" | "time";
  target_seconds: number[] | null;
  rest_seconds: number | null;
  youtube_url: string | null;
  technical_note: string | null;
  muscle_group: string | null;
  sort_order: number;
  superset_group: string | null;
  library_exercise_id: string | null;
  created_at: string;
  // joined
  logs?: ExerciseLog[];
}

export interface ExerciseLog {
  id: string;
  exercise_id: string;
  student_id: string;
  session_id: string;
  weight_kg: number | null;
  completed_sets: number | null;
  target_reps: number[] | null;
  actual_reps: (number | null)[] | null;
  measure_type: "reps" | "time";
  target_seconds: number[] | null;
  actual_seconds: (number | null)[] | null;
  actual_weights: (number | null)[] | null;
  rpe: number | null;
  comment: string | null;
  logged_at: string;
}

export interface VideoCorrection {
  id: string;
  student_id: string;
  trainer_id: string;
  exercise_name: string;
  video_url: string;
  student_comment: string | null;
  trainer_response: string | null;
  status: "pending" | "reviewed";
  created_at: string;
  reviewed_at: string | null;
  // joined
  student?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  type: "session_logged" | "correction_submitted" | "correction_reviewed" | "assignment_completed" | "session_rescheduled" | "message_received" | "routine_assigned";
  message: string;
  reference_id: string | null;
  read: boolean;
  created_at: string;
}

export interface ExerciseLibraryItem {
  id: string;
  trainer_id: string | null;
  name: string;
  name_en: string | null;
  category: string | null;   // inf|sup|core|pot|mov|calent|func
  subcategory: string | null;
  pattern: string | null;    // legacy / backward compat
  muscle_group: string;
  muscle_primary: string | null;
  muscle_secondary: string | null;
  equipment: string | null;
  level: number | null;
  is_global: boolean;
  description: string | null;
  youtube_url: string | null;
  image_url: string | null;
  created_at: string;
}

export interface BodyMeasurement {
  id: string;
  student_id: string;
  trainer_id: string;
  measured_at: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  created_at: string;
}

export interface ProgressPhoto {
  id: string;
  student_id: string;
  trainer_id: string | null;
  photo_url: string;
  photo_type: "front" | "side" | "back";
  taken_at: string;
  created_at: string;
}

// Weekly load aggregation
export interface WeeklyLoad {
  week_start: string;
  total_volume: number; // sum of weight_kg * completed_sets
  sessions_count: number;
  avg_rpe: number;
}
