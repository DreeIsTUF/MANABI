import { ClipboardList } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { FigureStrip, Panel } from "@/components/Ledger";
import { ExamBadge } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { EmptyState } from "@/components/States";
import { AttemptReviewPanel } from "@/components/AttemptReviewPanel";
import { CATEGORY_META } from "@/lib/categories";
import { getAttempts, getExams } from "@/lib/data";

export default async function AdminResults() {
  const [attempts, exams] = await Promise.all([getAttempts(), getExams()]);
  // Surface flagged (proctoring-concern) attempts first.
  const ATTEMPTS = [...attempts].sort(
    (a, b) =>
      Number(b.status === "flagged") - Number(a.status === "flagged")
  );
  const examById = (id: string) => exams.find((e) => e.id === id);
  const flagged = ATTEMPTS.filter((a) => a.status === "flagged").length;
  const passes = ATTEMPTS.filter((a) => a.overallPass).length;
  const avg = ATTEMPTS.length
    ? Math.round(
        (ATTEMPTS.reduce((n, a) => n + a.overallScore / a.overallMax, 0) /
          ATTEMPTS.length) *
          100
      )
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="Institute results"
        lede="Every attempt across every teacher and level, with the proctoring flags surfaced but never auto-failing."
      />

      <div className="mt-6">
        <FigureStrip
          items={[
            { value: String(ATTEMPTS.length), label: "Attempts recorded" },
            { value: String(passes), label: "Overall passes", tone: "matcha" },
            { value: `${avg}%`, label: "Mean score" },
            { value: String(flagged), label: "Proctoring flags", tone: "hanko" },
          ]}
        />
      </div>

      {ATTEMPTS.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon={ClipboardList}
            title="No attempts recorded yet"
            message="Institute-wide results will appear here as students complete exams across all teachers and levels."
          />
        </div>
      )}

      <div className="mt-6 space-y-4">
        {ATTEMPTS.map((a) => {
          const exam = examById(a.examId);
          return (
            <Panel key={a.id}>
              <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  {exam && (
                    <ExamBadge category={exam.category} level={exam.level} />
                  )}
                  <div>
                    <div className="font-medium text-sumi">{a.studentName}</div>
                    <div className="text-xs text-tertiary">
                      {exam ? `${CATEGORY_META[exam.category].label} · ` : ""}
                      {exam?.title} · submitted {a.submittedAt}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {(a.tabSwitchCount > 0 || a.fullscreenExitCount > 0) && (
                    <span className="rounded-lg bg-[color-mix(in_srgb,var(--color-hanko)_10%,transparent)] px-2.5 py-1 text-xs font-medium text-hanko-deep">
                      ⚑ {a.tabSwitchCount} tab · {a.fullscreenExitCount} exit
                    </span>
                  )}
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
                      {a.overallPass ? "合 Overall pass" : "否 Overall fail"}
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid gap-x-8 gap-y-3 px-5 py-4 sm:grid-cols-2">
                {exam && exam.category !== "JLPT" ? (
                  <div className="flex items-center gap-3">
                    <div className="w-40 shrink-0 text-sm text-secondary">
                      Overall
                    </div>
                    <div className="flex-1">
                      <ScoreBar
                        score={a.overallScore}
                        max={a.overallMax}
                        threshold={a.sectionResults[0]?.threshold ?? 0}
                        passed={a.overallPass}
                      />
                    </div>
                    <div className="w-16 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums text-sumi">
                      {a.overallScore}/{a.overallMax}
                    </div>
                  </div>
                ) : (
                  a.sectionResults.map((s) => (
                    <div key={s.sectionId} className="flex items-center gap-3">
                      <div className="w-40 shrink-0 text-sm text-secondary">
                        {s.name}
                      </div>
                      <div className="flex-1">
                        <ScoreBar
                          score={s.score}
                          max={s.max}
                          threshold={s.threshold}
                          passed={s.passed}
                        />
                      </div>
                      <div className="w-16 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums text-sumi">
                        {s.score}/{s.max}
                      </div>
                    </div>
                  ))
                )}
                <div className="sm:col-span-2">
                  <AttemptReviewPanel
                    attemptId={a.id}
                    flat={!!exam && exam.category !== "JLPT"}
                    studentName={a.studentName}
                  />
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
