/**
 * Shared helpers for converting between the free-text "reps" quick-entry
 * format (e.g. "15-12-10-8") and structured per-set rep arrays.
 */

/** Extracts every integer found in a free-text reps string, in order. */
export function parseRepsText(text: string): number[] {
  const matches = text.match(/\d+/g);
  return matches ? matches.map(Number) : [];
}

/** Serializes a per-set rep array back into the quick-entry text format. */
export function formatTargetsToReps(targets: number[]): string {
  return targets.join("-");
}

/** Rangos válidos, iguales para el objetivo y para lo que carga el alumno. */
export const REPS_RANGE = { min: 1, max: 30 } as const;
export const SECONDS_RANGE = { min: 3, max: 300 } as const;

function inRange(n: number, range: { min: number; max: number }): boolean {
  return Number.isInteger(n) && n >= range.min && n <= range.max;
}

/** Valid trainer-defined target rep value (routine builder). */
export function isValidTargetRep(n: number): boolean {
  return inRange(n, REPS_RANGE);
}

/** Valid student-logged actual rep value. */
export function isValidActualRep(n: number): boolean {
  return inRange(n, REPS_RANGE);
}

/**
 * Serializes a per-set seconds array into the quick-entry text format for
 * time-mode (isometric) exercises, using the real double-prime character
 * (″, U+2033) — not the ASCII quote (") — so the legacy `reps` text field
 * stays a correct, readable fallback for surfaces that were never updated
 * for structured time targets (PDF export, routine library, manual-session
 * flows). parseRepsText already strips non-digit characters, so "30″-45″"
 * round-trips back into [30, 45] without any changes needed there.
 */
export function formatTargetsToSecondsText(targets: number[]): string {
  return targets.map(t => `${t}″`).join("-");
}

/** Valid trainer-defined target hold time, in seconds (routine builder). */
export function isValidTargetSeconds(n: number): boolean {
  return inRange(n, SECONDS_RANGE);
}

/** Valid student-logged actual hold time, in seconds. */
export function isValidActualSeconds(n: number): boolean {
  return inRange(n, SECONDS_RANGE);
}
