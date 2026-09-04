import Link from "next/link";
import { BarChart3, Layers } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { ExamBadge, HankoStamp } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { EmptyState } from "@/components/States";
import { AttemptReviewPanel } from "@/components/AttemptReviewPanel";
import { requireUser } from "@/lib/authz";
import { CATEGORY_META } from "@/lib/categories";
import { getExamsByPublisher, getAttemptsForPublisher } from "@/lib/data";

export default async function TeacherResults() {
  const user = await requireUser();
  const [myExams, allAtt] = await Promise.all([
    getExamsByPublisher(user.id),
    getAttemptsForPublisher(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="My results"
        lede="Attempts on the exams you published, section by section, with proctoring flags visible but never auto-failing."
      />

      {allAtt.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={BarChart3}
            title="No attempts yet"
            message="Once students sit an exam you published, their section-by-section results will appear here."
          >
            <Link href="/teacher/build" className="btn btn-primary">
              <Layers size={16} /> Build an exam
            </Link>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {myExams.map((exam) => {
          const attempts = allAtt
            .filter((a) => a.examId === exam.id)
            .sort(
              (a, b) =>
                Number(b.status === "flagged") - Number(a.status === "flagged")
            );
          if (attempts.length === 0) return null;
          const passes = attempts.filter((a) => a.overallPass).length;
          return (
            <Panel key={exam.id}>
              <header className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <ExamBadge category={exam.category} level={exam.level} />
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
                      {exam.title}
                    </h2>
                    <p className="text-xs text-tertiary">
                      {CATEGORY_META[exam.category].label}
                      {exam.assignedClass ? ` · ${exam.assignedClass}` : ""}
                    </p>
                  </div>
                </div>
                <div className="font-[family-name:var(--font-mono)] text-sm text-secondary">
                  {passes}/{attempts.length} passed overall
                </div>
              </header>

              <div className="divide-y divide-line">
                {attempts.map((a) => (
                  <div key={a.id} className="px-5 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <HankoStamp passed={a.overallPass} />
                        <div>
                          <div className="font-medium text-sumi">
                            {a.studentName}
                          </div>
                          <div className="text-xs text-tertiary">
                            submitted {a.submittedAt}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {a.status === "flagged" && (
                          <span className="rounded-full bg-hanko px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-white">
                            Flagged
                          </span>
                        )}
                        {(a.tabSwitchCount > 0 || a.fullscreenExitCount > 0) && (
                          <span className="rounded-lg bg-[color-mix(in_srgb,var(--color-hanko)_10%,transparent)] px-2.5 py-1 text-xs font-medium text-hanko-deep">
                            ⚑ {a.tabSwitchCount} tab · {a.fullscreenExitCount}{" "}
                            exit
                          </span>
                        )}
                        <div className="font-[family-name:var(--font-mono)] text-lg font-semibold tabular-nums text-sumi">
                          {a.overallScore}
                          <span className="text-tertiary">/{a.overallMax}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                      {exam.category !== "JLPT" ? (
                        <div className="flex items-center gap-3">
                          <span className="w-36 shrink-0 text-sm text-secondary">
                            Overall
                          </span>
                          <span className="flex-1">
                            <ScoreBar
                              score={a.overallScore}
                              max={a.overallMax}
                              threshold={a.sectionResults[0]?.threshold ?? 0}
                              passed={a.overallPass}
                            />
                          </span>
                          <span
                            className={`w-14 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums ${
                              a.overallPass ? "text-matcha-deep" : "text-hanko-deep"
                            }`}
                          >
                            {a.overallScore}
                          </span>
                        </div>
                      ) : (
                        a.sectionResults.map((s) => (
                          <div
                            key={s.sectionId}
                            className="flex items-center gap-3"
                          >
                            <span className="w-36 shrink-0 text-sm text-secondary">
                              {s.name}
                            </span>
                            <span className="flex-1">
                              <ScoreBar
                                score={s.score}
                                max={s.max}
                                threshold={s.threshold}
                                passed={s.passed}
                              />
                            </span>
                            <span
                              className={`w-14 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums ${
                                s.passed ? "text-matcha-deep" : "text-hanko-deep"
                              }`}
                            >
                              {s.score}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                    <AttemptReviewPanel
                      attemptId={a.id}
                      flat={exam.category !== "JLPT"}
                      studentName={a.studentName}
                    />
                  </div>
                ))}
              </div>
            </Panel>
          );
        })}
        </div>
      )}
    </div>
  );
}
