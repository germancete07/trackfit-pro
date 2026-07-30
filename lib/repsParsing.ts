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

/** Valid range for a trainer-defined target rep value (routine builder). */
export function isValidTargetRep(n: number): boolean {
  return Number.isInteger(n) && n >= 6 && n <= 20;
}

/**
 * Valid range for a student-logged actual rep value. Lower floor than
 * isValidTargetRep — a student can fail a set below the prescribed target
 * (e.g. target 8, actually did 4 before failing) and that must be loggable.
 */
export function isValidActualRep(n: number): boolean {
  return Number.isInteger(n) && n >= 4 && n <= 20;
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

/** Valid range for a trainer-defined target hold time, in seconds (routine builder). */
export function isValidTargetSeconds(n: number): boolean {
  return Number.isInteger(n) && n >= 5 && n <= 60;
}

/**
 * Valid range for a student-logged actual hold time, in seconds. Lower floor
 * than isValidTargetSeconds — a student can fail a hold below the
 * prescribed target and that must be loggable.
 */
export function isValidActualSeconds(n: number): boolean {
  return Number.isInteger(n) && n >= 3 && n <= 60;
}
