/**
 * Pure, DB-free exam-integrity rules — shared by the server actions and covered
 * by unit tests, so timing/flag behavior has one definition.
 */

// Grace for network latency / clock skew when enforcing deadlines.
export const DEADLINE_GRACE_MS = 8000;

// A proctoring count strictly above this flags the attempt.
export const FLAG_THRESHOLD = 2;

export function isFlagged(tabSwitchCount: number, fullscreenExitCount: number): boolean {
  return tabSwitchCount > FLAG_THRESHOLD || fullscreenExitCount > FLAG_THRESHOLD;
}

/** Total wall-clock budget (ms) for a whole exam from its section limits. */
export function overallBudgetMs(sectionTimeLimitsMin: number[]): number {
  return sectionTimeLimitsMin.reduce((n, m) => n + m, 0) * 60_000;
}

export function sectionDeadlineMs(startedAtMs: number, timeLimitMin: number): number {
  return startedAtMs + timeLimitMin * 60_000;
}

/** Is a section's deadline (with grace) past `now`? */
export function isSectionExpired(
  deadlineMs: number,
  now: number,
  graceMs: number = DEADLINE_GRACE_MS
): boolean {
  return now > deadlineMs + graceMs;
}

/** Has an in-progress attempt blown past its total budget (→ auto-submit)? */
export function isAttemptAbandoned(
  startedAtMs: number,
  budgetMs: number,
  now: number,
  graceMs: number = DEADLINE_GRACE_MS
): boolean {
  return now >= startedAtMs + budgetMs + graceMs;
}
