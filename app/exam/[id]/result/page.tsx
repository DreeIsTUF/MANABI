import Link from "next/link";
import { Home, ScrollText, Eye } from "lucide-react";
import { ExamBadge, HankoStamp } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { AnswerReview } from "@/components/AnswerReview";
import { attemptById, examById } from "@/lib/data";
import { getAttemptReview } from "@/lib/actions";

export default async function ExamResult({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const { id } = await params;
  const { attempt: attemptId } = await searchParams;
  const attempt = attemptId ? await attemptById(attemptId) : null;
  const exam = await examById(id);

  if (!attempt) {
    return (
      <main className="paper-grid grid min-h-dvh place-items-center px-6">
        <div className="ledger max-w-md bg-washi px-8 py-10 text-center">
          <h1 className="text-xl font-bold text-sumi">
            No submitted attempt found
          </h1>
          <p className="mt-2 text-sm text-secondary">
            Results appear here right after you submit an exam.
          </p>
          <Link href="/student" className="btn btn-primary mt-6">
            <Home size={16} /> Back to exams
          </Link>
        </div>
      </main>
    );
  }

  const flagged =
    attempt.tabSwitchCount > 0 || attempt.fullscreenExitCount > 0;
  const isFlat = !!exam && exam.category !== "JLPT";
  // Guarded server-side: returns nothing unless the attempt is submitted AND
  // belongs to the signed-in student.
  const review = await getAttemptReview(attempt.id);

  return (
    <main className="paper-grid min-h-dvh">
      <div className="mx-auto max-w-2xl px-6 py-10">
        <div className="ledger overflow-hidden bg-washi rise">
          {/* verdict header */}
          <div className="flex flex-col items-center gap-4 border-b border-line bg-indigo px-6 py-9 text-center">
            <HankoStamp passed={attempt.overallPass} />
            <div>
              <h1 className="text-2xl font-bold text-washi">
                {attempt.overallPass ? "Overall pass" : "Overall fail"}
              </h1>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-sm text-washi/70">
                {attempt.overallScore} / {attempt.overallMax} points
              </p>
              {exam && (
                <div className="mt-3 inline-flex items-center gap-2 text-sm text-washi/80">
                  <span className="rounded-lg bg-white/15 p-0.5">
                    <ExamBadge
                      category={exam.category}
                      level={exam.level}
                      size="sm"
                    />
                  </span>{" "}
                  {exam.title}
                </div>
              )}
            </div>
          </div>

          {/* per-section verdict (JLPT) or single overall bar (flat) */}
          <div className="px-6 py-5">
            {isFlat ? (
              <>
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-tertiary">
                  Your score
                </h2>
                <ScoreBar
                  score={attempt.overallScore}
                  max={attempt.overallMax}
                  threshold={attempt.sectionResults[0]?.threshold ?? 0}
                  passed={attempt.overallPass}
                />
              </>
            ) : (
            <>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-tertiary">
              Section by section
            </h2>
            <ul className="space-y-4">
              {attempt.sectionResults.map((s) => (
                <li key={s.sectionId}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-sm font-medium text-sumi">
                      {s.name}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-sm tabular-nums text-secondary">
                        {s.score}/{s.max}
                      </span>
                      <span
                        className={
                          s.passed
                            ? "font-semibold text-matcha-deep"
                            : "font-semibold text-hanko-deep"
                        }
                      >
                        {s.passed ? "合" : "否"}
                      </span>
                    </span>
                  </div>
                  <ScoreBar
                    score={s.score}
                    max={s.max}
                    threshold={s.threshold}
                    passed={s.passed}
                  />
                </li>
              ))}
            </ul>

            {!attempt.overallPass &&
              attempt.sectionResults.some((s) => !s.passed) && (
                <p className="mt-5 rounded-lg border border-line bg-washi-deep/50 px-4 py-3 text-sm leading-relaxed text-secondary">
                  <span className="font-semibold text-hanko-deep">
                    One section fell below its threshold.
                  </span>{" "}
                  Under JLPT rules that fails the whole exam, even where your
                  total would otherwise pass.
                </p>
              )}
            </>
            )}

            {/* proctoring summary */}
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <Eye size={16} className="text-tertiary" />
              <span className="text-sm text-secondary">
                Proctoring:{" "}
                {flagged ? (
                  <span className="font-medium text-hanko-deep">
                    {attempt.tabSwitchCount} tab switch
                    {attempt.tabSwitchCount === 1 ? "" : "es"},{" "}
                    {attempt.fullscreenExitCount} fullscreen exit
                    {attempt.fullscreenExitCount === 1 ? "" : "s"} recorded
                  </span>
                ) : (
                  <span className="font-medium text-matcha-deep">
                    clean — no flags
                  </span>
                )}
              </span>
            </div>
          </div>

          {review.ok && review.data && (
            <AnswerReview sections={review.data} flat={isFlat} />
          )}

          <div className="flex flex-col gap-3 border-t border-line px-6 py-5 sm:flex-row sm:justify-end">
            <Link href="/student/results" className="btn btn-ghost">
              <ScrollText size={16} /> My transcript
            </Link>
            <Link href="/student" className="btn btn-primary">
              <Home size={16} /> Back to exams
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
