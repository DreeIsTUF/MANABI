"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { Check, X, Minus, CircleCheckBig } from "lucide-react";
import { SpeakButton } from "./SpeakButton";
import type { ReviewQuestion, ReviewSection } from "@/lib/types";

/** Post-submission answer review: every question, what the student picked, and
 *  — where they got it wrong — what the answer actually was.
 *
 *  Audio: the exam's replay cap is deliberately dropped here. The cap exists to
 *  keep a listening question a listening question while it is being scored;
 *  once the attempt is closed it protects nothing, and re-listening while
 *  reading the transcript is the entire point of review.
 */
export function AnswerReview({
  sections,
  flat,
  answerLabel = "Your answer",
  bare = false,
}: {
  sections: ReviewSection[];
  flat: boolean;
  /** Marks the picked option. Staff views read "Selected", not "Your answer". */
  answerLabel?: string;
  /** Drop the section chrome (top rule, padding, heading) when the caller
   *  already provides its own frame — e.g. inside a teacher's disclosure. */
  bare?: boolean;
}) {
  const [wrongOnly, setWrongOnly] = useState(false);

  const { total, wrong } = useMemo(() => {
    const qs = sections.flatMap((s) => s.questions);
    return { total: qs.length, wrong: qs.filter((q) => !q.isCorrect).length };
  }, [sections]);

  const shown = useMemo(
    () =>
      sections
        .map((s) => ({
          ...s,
          questions: wrongOnly
            ? s.questions.filter((q) => !q.isCorrect)
            : s.questions,
        }))
        .filter((s) => s.questions.length > 0),
    [sections, wrongOnly]
  );

  if (total === 0) return null;

  // Numbers run across the whole attempt and are taken from the unfiltered
  // list, so "incorrect only" shows Q3, Q7… rather than renumbering to 1, 2.
  const numberOf = new Map<string, number>();
  sections.forEach((s) =>
    s.questions.forEach((q) => numberOf.set(q.id, numberOf.size + 1))
  );

  return (
    <section
      className={clsx(!bare && "border-t border-line px-4 py-5 sm:px-6")}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!bare && (
          <h2 className="text-sm font-bold uppercase tracking-wide text-tertiary">
            Answer review
          </h2>
        )}
        <div
          className="inline-flex rounded-lg border border-line-strong bg-washi p-0.5"
          role="group"
          aria-label="Filter reviewed questions"
        >
          <FilterTab
            active={!wrongOnly}
            onClick={() => setWrongOnly(false)}
            label={`Show all (${total})`}
          />
          <FilterTab
            active={wrongOnly}
            onClick={() => setWrongOnly(true)}
            label={`Incorrect only (${wrong})`}
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-line bg-washi-deep/40 px-4 py-8 text-center text-sm text-secondary">
          <CircleCheckBig size={16} className="text-matcha" />
          Nothing to review — every answer was correct.
        </p>
      ) : (
        <div className="mt-5 space-y-6">
          {shown.map((s) => {
            const secWrong = s.questions.filter((q) => !q.isCorrect).length;
            return (
              <div key={s.sectionId}>
                {!flat && (
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                    <h3 className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-wide text-sumi">
                      {s.name}
                    </h3>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-tertiary">
                      {s.questions.length - secWrong}/{s.questions.length}{" "}
                      correct
                    </span>
                  </div>
                )}
                <ul className="space-y-3">
                  {s.questions.map((q) => (
                    <ReviewItem
                      key={q.id}
                      q={q}
                      number={numberOf.get(q.id) ?? 0}
                      answerLabel={answerLabel}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function FilterTab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        "rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-indigo text-washi"
          : "text-secondary hover:bg-washi-deep hover:text-sumi"
      )}
    >
      {label}
    </button>
  );
}

function ReviewItem({
  q,
  number,
  answerLabel,
}: {
  q: ReviewQuestion;
  number: number;
  answerLabel: string;
}) {
  const unanswered = q.selectedIndex == null;
  return (
    <li
      className={clsx(
        "rounded-xl border bg-washi p-4",
        q.isCorrect ? "border-line" : "border-hanko/35"
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="font-[family-name:var(--font-mono)] text-xs text-tertiary">
          Question {number}
        </span>
        <Verdict correct={q.isCorrect} unanswered={unanswered} />
        <span className="ml-auto font-[family-name:var(--font-mono)] text-xs text-tertiary">
          {q.isCorrect ? q.points : 0}/{q.points} pts
        </span>
      </div>

      {q.promptAudioScript && (
        <div className="mb-3 rounded-lg border border-line bg-washi-deep/40 px-3 py-2.5">
          <SpeakButton
            variant="soft"
            text={`${q.promptText} ${q.promptAudioScript}`}
            transcript={`${q.promptText}\n\n${q.promptAudioScript}`}
          />
        </div>
      )}

      {q.passage && (
        <p className="mb-3 rounded-lg border border-line bg-washi-deep/40 px-3 py-2.5 text-sm leading-loose text-sumi">
          {q.passage}
        </p>
      )}

      <p className="font-[family-name:var(--font-display)] text-[1.0625rem] leading-relaxed text-sumi">
        {q.promptText}
      </p>

      <ul className="mt-3 space-y-1.5">
        {q.options.map((opt, i) => {
          const picked = q.selectedIndex === i;
          const isKey = q.correctIndex === i;
          return (
            <li
              key={i}
              className={clsx(
                "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm",
                picked && q.isCorrect && "border-matcha bg-matcha/10",
                picked && !q.isCorrect && "border-hanko bg-hanko/10",
                !picked && isKey && "border-matcha/60 bg-matcha/[0.06]",
                !picked && !isKey && "border-line text-secondary"
              )}
            >
              <span
                className={clsx(
                  "grid h-5 w-5 shrink-0 place-items-center rounded font-[family-name:var(--font-mono)] text-[0.7rem] font-semibold",
                  picked && q.isCorrect && "bg-matcha text-white",
                  picked && !q.isCorrect && "bg-hanko text-white",
                  !picked && isKey && "bg-matcha/20 text-matcha-deep",
                  !picked && !isKey && "bg-washi-deep text-tertiary"
                )}
              >
                {picked ? (
                  q.isCorrect ? (
                    <Check size={12} strokeWidth={3} />
                  ) : (
                    <X size={12} strokeWidth={3} />
                  )
                ) : (
                  i + 1
                )}
              </span>
              <span className="min-w-0 flex-1 break-words text-sumi">{opt}</span>
              {picked && (
                <span className="shrink-0 self-center whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-wide text-tertiary">
                  {answerLabel}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {!q.isCorrect && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-matcha/10 px-3 py-2.5 text-sm leading-relaxed text-matcha-deep">
          <Check size={15} className="mt-0.5 shrink-0" strokeWidth={3} />
          <span>
            <span className="font-semibold">Correct answer:</span>{" "}
            {q.options[q.correctIndex]}
          </span>
        </p>
      )}
    </li>
  );
}

function Verdict({
  correct,
  unanswered,
}: {
  correct: boolean;
  unanswered: boolean;
}) {
  if (unanswered)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-washi-deep px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-secondary">
        <Minus size={11} strokeWidth={3} /> Not answered
      </span>
    );
  return correct ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-matcha/12 px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-matcha-deep">
      <Check size={11} strokeWidth={3} /> Correct
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-hanko/12 px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide text-hanko-deep">
      <X size={11} strokeWidth={3} /> Incorrect
    </span>
  );
}
