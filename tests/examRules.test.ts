import { describe, it, expect } from "vitest";
import {
  isFlagged,
  overallBudgetMs,
  sectionDeadlineMs,
  isSectionExpired,
  isAttemptAbandoned,
  DEADLINE_GRACE_MS,
} from "../lib/examRules";

describe("isFlagged (threshold > 2)", () => {
  it("flags when either count exceeds 2", () => {
    expect(isFlagged(3, 0)).toBe(true);
    expect(isFlagged(0, 3)).toBe(true);
  });
  it("does not flag at or below 2", () => {
    expect(isFlagged(2, 2)).toBe(false);
    expect(isFlagged(0, 0)).toBe(false);
  });
});

describe("budget & deadlines", () => {
  it("overallBudgetMs sums section minutes", () => {
    expect(overallBudgetMs([20, 40, 30])).toBe(90 * 60_000);
    expect(overallBudgetMs([])).toBe(0);
  });

  it("sectionDeadlineMs adds the limit", () => {
    expect(sectionDeadlineMs(1000, 2)).toBe(1000 + 120_000);
  });

  it("isSectionExpired honours the grace window", () => {
    const dl = 100_000;
    expect(isSectionExpired(dl, dl + DEADLINE_GRACE_MS - 1)).toBe(false);
    expect(isSectionExpired(dl, dl + DEADLINE_GRACE_MS + 1)).toBe(true);
  });

  it("isAttemptAbandoned only after budget + grace", () => {
    const start = 0;
    const budget = 60_000;
    expect(isAttemptAbandoned(start, budget, budget + DEADLINE_GRACE_MS - 1)).toBe(false);
    expect(isAttemptAbandoned(start, budget, budget + DEADLINE_GRACE_MS + 1)).toBe(true);
  });
});
