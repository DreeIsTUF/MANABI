"use client";

import { useState } from "react";
import { ChevronDown, ListChecks, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { AnswerReview } from "./AnswerReview";
import { getAttemptReview } from "@/lib/actions";
import type { ReviewSection } from "@/lib/types";

/** Collapsed "see what they answered" disclosure for a staff results list.
 *
 *  The answer key is fetched on first expand rather than with the page: a
 *  teacher's results screen can list dozens of attempts, and pulling every
 *  question for every one of them up front would be a large query for data
 *  that is usually never looked at. The fetch goes through the same guarded
 *  action the student view uses — the teacher only gets attempts on exams they
 *  published, and only once submitted.
 */
export function AttemptReviewPanel({
  attemptId,
  flat,
  studentName,
}: {
  attemptId: string;
  flat: boolean;
  studentName: string;
}) {
  const [open, setOpen] = useState(false);
  const [sections, setSections] = useState<ReviewSection[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (sections || loading) return;
    setLoading(true);
    const res = await getAttemptReview(attemptId);
    setLoading(false);
    if (res.ok && res.data) setSections(res.data);
    else setError(res.ok ? "No answers recorded." : res.error);
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo transition-colors hover:text-indigo-ink"
      >
        <ListChecks size={15} />
        {open ? "Hide answers" : "Review answers"}
        <ChevronDown
          size={15}
          className={clsx("transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="mt-3">
          {loading && (
            <p className="flex items-center gap-2 py-4 text-sm text-secondary">
              <Loader2 size={15} className="animate-spin text-indigo" />
              Loading {studentName}&rsquo;s answers…
            </p>
          )}
          {error && (
            <p className="rounded-lg border border-line bg-washi-deep/40 px-3 py-2.5 text-sm text-secondary">
              {error}
            </p>
          )}
          {sections && (
            <AnswerReview
              bare
              sections={sections}
              flat={flat}
              answerLabel="Selected"
            />
          )}
        </div>
      )}
    </div>
  );
}
