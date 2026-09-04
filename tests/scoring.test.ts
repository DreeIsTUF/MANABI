import { describe, it, expect } from "vitest";
import { scoreAttempt } from "../lib/scoring";

const sections = [
  { id: "v", maxPoints: 60, passThreshold: 19 },
  { id: "g", maxPoints: 60, passThreshold: 19 },
];
const slots = [
  { sectionId: "v", questionId: "q1", points: 5 },
  { sectionId: "v", questionId: "q2", points: 5 },
  { sectionId: "g", questionId: "q3", points: 5 },
  { sectionId: "g", questionId: "q4", points: 5 },
];

describe("scoreAttempt", () => {
  it("all correct → full marks and overall pass", () => {
    const r = scoreAttempt(sections, slots, new Set(["q1", "q2", "q3", "q4"]));
    expect(r.overallScore).toBe(120);
    expect(r.overallMax).toBe(120);
    expect(r.overallPass).toBe(true);
    expect(r.sections.every((s) => s.score === 60 && s.passed)).toBe(true);
  });

  it("no answers → zero and overall fail", () => {
    const r = scoreAttempt(sections, slots, new Set());
    expect(r.overallScore).toBe(0);
    expect(r.overallPass).toBe(false);
    expect(r.sections.every((s) => !s.passed)).toBe(true);
  });

  it("JLPT sectional rule: one weak section fails the whole exam", () => {
    // Vocabulary fully correct (60), Grammar all wrong (0 < 19 threshold).
    const r = scoreAttempt(sections, slots, new Set(["q1", "q2"]));
    const v = r.sections.find((s) => s.sectionId === "v")!;
    const g = r.sections.find((s) => s.sectionId === "g")!;
    expect(v.passed).toBe(true);
    expect(g.passed).toBe(false);
    expect(r.overallScore).toBe(60); // a "high" total…
    expect(r.overallPass).toBe(false); // …but overall still fails
  });

  it("section with no questions scores 0 (no divide-by-zero)", () => {
    const r = scoreAttempt(
      [{ id: "empty", maxPoints: 60, passThreshold: 19 }],
      [],
      new Set()
    );
    expect(r.sections[0].score).toBe(0);
    expect(r.sections[0].passed).toBe(false);
  });

  it("passes exactly at the threshold, fails just below", () => {
    const s = [{ id: "x", maxPoints: 60, passThreshold: 30 }];
    const sl = [{ sectionId: "x", questionId: "a", points: 60 }];
    expect(scoreAttempt(s, sl, new Set(["a"])).sections[0].passed).toBe(true); // 60 >= 30
    expect(scoreAttempt(s, sl, new Set()).sections[0].passed).toBe(false); // 0 < 30
  });

  it("no sections → overall fail", () => {
    expect(scoreAttempt([], [], new Set()).overallPass).toBe(false);
  });
});
