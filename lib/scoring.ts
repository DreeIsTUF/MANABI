/**
 * Pure, DB-free exam scoring — the single source of truth used by the submit
 * action and covered directly by unit tests. Section score is the fraction of a
 * section's answered-correct points scaled onto its maxPoints; a section passes
 * at/above its threshold; the overall passes only if EVERY section passes
 * (the JLPT sectional rule).
 */
export interface ScoringSection {
  id: string;
  maxPoints: number;
  passThreshold: number;
}
export interface ScoringSlot {
  sectionId: string;
  questionId: string;
  points: number;
}
export interface ScoredSection {
  sectionId: string;
  score: number;
  maxScore: number;
  passed: boolean;
}
export interface ScoreResult {
  sections: ScoredSection[];
  overallScore: number;
  overallMax: number;
  overallPass: boolean;
}

export function scoreAttempt(
  sections: ScoringSection[],
  slots: ScoringSlot[],
  correctQuestionIds: ReadonlySet<string>
): ScoreResult {
  const scored: ScoredSection[] = sections.map((sec) => {
    const secSlots = slots.filter((s) => s.sectionId === sec.id);
    const totalPts = secSlots.reduce((n, s) => n + s.points, 0) || 1;
    const gotPts = secSlots.reduce(
      (n, s) => n + (correctQuestionIds.has(s.questionId) ? s.points : 0),
      0
    );
    const score = Math.round((gotPts / totalPts) * sec.maxPoints);
    return {
      sectionId: sec.id,
      score,
      maxScore: sec.maxPoints,
      passed: score >= sec.passThreshold,
    };
  });

  const overallScore = scored.reduce((n, s) => n + s.score, 0);
  const overallMax = scored.reduce((n, s) => n + s.maxScore, 0);
  const overallPass = scored.length > 0 && scored.every((s) => s.passed);

  return { sections: scored, overallScore, overallMax, overallPass };
}
