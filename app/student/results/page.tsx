import Link from "next/link";
import { ListChecks } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { ExamBadge, HankoStamp } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { requireUser } from "@/lib/authz";
import { CATEGORY_META } from "@/lib/categories";
import { getAttemptsForStudent, getExams } from "@/lib/data";

export default async function StudentResults() {
  const user = await requireUser();
  const [mine, exams] = await Promise.all([
    getAttemptsForStudent(user.id),
    getExams(),
  ]);
  const examByIdAll = (id: string) => exams.find((e) => e.id === id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <PageHead
        title="My results"
        lede="Your transcript. Remember: one weak section fails the whole exam, no matter how high the total."
      />

      {mine.length === 0 ? (
        <div className="mt-8 ledger px-6 py-16 text-center">
          <div className="mx-auto mb-4 genko-cell h-14 w-14">
            <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-indigo">
              白
            </span>
          </div>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
            No attempts yet
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Your results will appear here the moment you submit your first exam.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {mine.map((a) => {
            const exam = examByIdAll(a.examId);
            return (
              <Panel key={a.id}>
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <div className="flex items-center gap-3">
                    {exam && (
                      <ExamBadge category={exam.category} level={exam.level} />
                    )}
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-sumi">
                        {exam?.title}
                      </h2>
                      <p className="text-xs text-tertiary">
                        {exam ? CATEGORY_META[exam.category].label : ""} · submitted{" "}
                        {a.submittedAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-[family-name:var(--font-mono)] text-lg font-semibold tabular-nums text-sumi">
                        {a.overallScore}
                        <span className="text-tertiary">/{a.overallMax}</span>
                      </div>
                      <div
                        className={
                          a.overallPass
                            ? "text-xs font-semibold text-matcha-deep"
                            : "text-xs font-semibold text-hanko-deep"
                        }
                      >
                        {a.overallPass ? "Overall pass" : "Overall fail"}
                      </div>
                    </div>
                    <HankoStamp passed={a.overallPass} />
                  </div>
                </div>
                <div className="space-y-3 px-5 py-4">
                  {exam && exam.category !== "JLPT" ? (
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
                        className={`w-20 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums ${
                          a.overallPass ? "text-matcha-deep" : "text-hanko-deep"
                        }`}
                      >
                        {a.overallScore}/{a.overallMax}
                      </span>
                    </div>
                  ) : (
                    a.sectionResults.map((s) => (
                      <div key={s.sectionId} className="flex items-center gap-3">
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
                          className={`w-20 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums ${
                            s.passed ? "text-matcha-deep" : "text-hanko-deep"
                          }`}
                        >
                          {s.score}/{s.max}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="border-t border-line px-5 py-3">
                  <Link
                    href={`/exam/${a.examId}/result?attempt=${a.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo hover:text-indigo-ink"
                  >
                    <ListChecks size={15} /> Review answers
                  </Link>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
