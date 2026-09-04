"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowLeft, Check, Dumbbell, Loader2, RotateCcw } from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { ExamBadge, HankoStamp } from "@/components/Badges";
import { ScoreBar } from "@/components/ScoreBar";
import { AnswerReview } from "@/components/AnswerReview";
import { CATEGORY_META } from "@/lib/categories";
import {
  loadExamRoom,
  scorePractice,
  type ExamRoom,
  type PracticeResult,
} from "@/lib/actions";

export function PracticeRoom({ id }: { id: string }) {
  const [room, setRoom] = useState<ExamRoom | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);

  useEffect(() => {
    (async () => {
      const res = await loadExamRoom(id);
      if (res.ok) setRoom(res.data);
      else setLoadError(res.error);
    })();
  }, [id]);

  if (loadError)
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <p className="text-secondary">{loadError}</p>
      </main>
    );
  if (!room)
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <Loader2 className="animate-spin text-indigo" />
      </main>
    );

  const isFlat = room.category !== "JLPT";
  const allQuestions = room.sections.flatMap((s) => s.questions);
  const answeredCount = allQuestions.filter((q) => answers[q.id] != null).length;

  async function submit() {
    setSubmitting(true);
    const res = await scorePractice({ examId: id, answers });
    setSubmitting(false);
    if (res.ok && res.data) {
      setResult(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="paper-grid min-h-dvh">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href={`/student/practice/${CATEGORY_META[room.category].slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
        >
          <ArrowLeft size={15} /> Practice
        </Link>

        {/* header */}
        <div className="mt-4 flex items-start gap-3 sm:items-center">
          <ExamBadge category={room.category} level={room.level} size="lg" />
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-sumi sm:text-2xl">
              {room.title}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo">
              <Dumbbell size={14} className="shrink-0" /> Practice — unproctored,
              not recorded
            </p>
          </div>
        </div>

        {/* result panel */}
        {result && (
          <div className="mt-6 ledger overflow-hidden bg-washi rise">
            <div className="flex flex-col items-center gap-3 border-b border-line bg-indigo px-5 py-6 text-center sm:px-6 sm:py-7">
              <HankoStamp passed={result.overallPass} />
              <div>
                <h2 className="text-xl font-bold text-washi">
                  {result.overallPass ? "You'd pass" : "You'd fall short"}
                </h2>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-sm text-washi/70">
                  {result.overallScore} / {result.overallMax} points
                </p>
              </div>
            </div>
            <div className="space-y-4 px-5 py-5 sm:px-6">
              {isFlat ? (
                <ScoreBar
                  score={result.overallScore}
                  max={result.overallMax}
                  threshold={result.sections[0]?.threshold ?? 0}
                  passed={result.overallPass}
                />
              ) : (
                result.sections.map((s) => (
                  <div key={s.sectionId}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-sumi">{s.name}</span>
                      <span
                        className={
                          s.passed
                            ? "font-semibold text-matcha-deep"
                            : "font-semibold text-hanko-deep"
                        }
                      >
                        {s.score}/{s.max} {s.passed ? "合" : "否"}
                      </span>
                    </div>
                    <ScoreBar
                      score={s.score}
                      max={s.max}
                      threshold={s.threshold}
                      passed={s.passed}
                    />
                  </div>
                ))
              )}
            </div>

            <AnswerReview sections={result.review} flat={isFlat} />

            <div className="border-t border-line px-5 py-5 sm:px-6">
              <button onClick={reset} className="btn btn-ghost w-full sm:w-auto">
                <RotateCcw size={15} /> Practice again
              </button>
            </div>
          </div>
        )}

        {/* questions */}
        {!result && (
          <>
            <div className="mt-6 space-y-8">
              {room.sections.map((section, si) => (
                <section key={section.id}>
                  {!isFlat && (
                    <h2 className="mb-3 border-b border-line pb-2 font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-wide text-tertiary">
                      Section {si + 1} · {section.name}
                    </h2>
                  )}
                  <ul className="space-y-6">
                    {section.questions.map((q, qi) => (
                      <li key={q.id} className="ledger bg-washi p-4 sm:p-5">
                        <div className="mb-2 font-[family-name:var(--font-mono)] text-xs text-tertiary">
                          Question {qi + 1}
                        </div>
                        {q.promptAudioScript && (
                          <div className="mb-4 rounded-lg border border-line bg-washi-deep/40 px-4 py-3">
                            <SpeakButton
                              text={`${q.promptText} ${q.promptAudioScript}`}
                              transcript={`${q.promptText}\n\n${q.promptAudioScript}`}
                              playLimit={q.playLimit}
                            />
                          </div>
                        )}
                        {q.passage && (
                          <p className="mb-3 rounded-lg border border-line bg-washi-deep/40 px-4 py-3 text-[0.95rem] leading-loose text-sumi">
                            {q.passage}
                          </p>
                        )}
                        <p className="font-[family-name:var(--font-display)] text-[1.0625rem] leading-relaxed text-sumi sm:text-lg">
                          {q.promptText}
                        </p>
                        <ul className="mt-4 space-y-2">
                          {q.options.map((opt, oi) => {
                            const chosen = answers[q.id] === oi;
                            return (
                              <li key={oi}>
                                <button
                                  onClick={() =>
                                    setAnswers((a) => ({ ...a, [q.id]: oi }))
                                  }
                                  className={clsx(
                                    "flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-all sm:items-center sm:px-4",
                                    chosen
                                      ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_7%,transparent)]"
                                      : "border-line-strong hover:border-indigo hover:bg-washi-deep/40"
                                  )}
                                >
                                  <span
                                    className={clsx(
                                      "grid h-7 w-7 shrink-0 place-items-center rounded-lg border font-[family-name:var(--font-mono)] text-sm font-semibold",
                                      chosen
                                        ? "border-indigo bg-indigo text-washi"
                                        : "border-line-strong text-secondary"
                                    )}
                                  >
                                    {chosen ? <Check size={15} /> : oi + 1}
                                  </span>
                                  <span className="min-w-0 break-words text-[1.05rem] leading-7 text-sumi">
                                    {opt}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t border-line bg-canvas/80 py-4 backdrop-blur">
              <span className="font-[family-name:var(--font-mono)] text-sm text-tertiary">
                {answeredCount}/{allQuestions.length} answered
              </span>
              <button
                onClick={submit}
                disabled={submitting}
                className="btn btn-primary shrink-0"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Scoring…
                  </>
                ) : (
                  <>
                    <Check size={16} /> Submit practice
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
