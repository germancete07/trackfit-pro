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
