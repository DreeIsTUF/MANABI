"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import {
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Flag,
  AlertTriangle,
  Check,
  Loader2,
} from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { ExamBadge } from "@/components/Badges";
import { SECTION_KANJI } from "@/lib/mock";
import { CATEGORY_META } from "@/lib/categories";
import {
  loadExamRoom,
  startAttempt,
  saveAnswer,
  submitAttempt,
  beginSection as beginSectionAction,
  enterSectionIntro,
  getAttemptState,
  recordProctorEvent,
  type ExamRoom,
  type TakingSection,
} from "@/lib/actions";

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function ExamRoom({ id }: { id: string }) {
  const router = useRouter();

  const [room, setRoom] = useState<ExamRoom | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [phase, setPhase] = useState<"intro" | "questions">("intro");
  const [si, setSi] = useState(0);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [deadlineMs, setDeadlineMs] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [connLost, setConnLost] = useState(false); // mid-exam connection loss
  const pendingSaves = useRef<Map<string, number>>(new Map()); // qId -> optionIndex

  const [isFs, setIsFs] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const warnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fsExitCount = useRef(0); // auto-submit after the 2nd fullscreen exit
  const suppressProctor = useRef(false); // ignore the exit we trigger ourselves
  const autoSubmitRef = useRef<() => void>(() => {});
  const fsActive = useRef(false); // last-known fullscreen state (API or F11)

  // ---- Load exam, open/resume an attempt, and recover state (server-side) ----
  useEffect(() => {
    (async () => {
      const [roomRes, attemptRes] = await Promise.all([
        loadExamRoom(id),
        startAttempt(id),
      ]);
      if (!roomRes.ok) return setLoadError(roomRes.error);
      if (!attemptRes.ok) return setLoadError(attemptRes.error);
      const aId = attemptRes.data!.attemptId;
      setRoom(roomRes.data);
      setAttemptId(aId);

      // Fresh attempt: nothing to recover, skip the extra round-trip.
      if (!attemptRes.data!.resumed) return;

      // Recover: restore saved answers, current section, and remaining time.
      const state = await getAttemptState({ attemptId: aId });
      if (!state.ok || !state.data) return;
      const st = state.data;
      if (st.status === "submitted") {
        router.replace(`/exam/${id}/result?attempt=${aId}`);
        return;
      }
      setAnswers(st.answers);
      if (st.currentSectionId) {
        const idx = roomRes.data.sections.findIndex(
          (s) => s.id === st.currentSectionId
        );
        if (idx >= 0) {
          setSi(idx);
          if (st.sectionDeadline) {
            // Resume mid-section; an already-expired deadline auto-advances.
            setDeadlineMs(st.sectionDeadline);
            setNow(Date.now());
            setPhase("questions");
          } else {
            // Arrived at this section's intro but hadn't started its clock.
            setPhase("intro");
          }
        }
      }
    })();
  }, [id, router]);

  const blocks: TakingSection[] = room?.sections ?? [];
  const block = blocks[si];

  const flash = useCallback((msg: string) => {
    setWarning(msg);
    if (warnTimer.current) clearTimeout(warnTimer.current);
    warnTimer.current = setTimeout(() => setWarning(null), 4000);
  }, []);

  // ---- Proctoring: persist each event + enforce auto-submit rules ----
  //   · switching tabs once            → auto-submit
  //   · leaving fullscreen a 2nd time  → auto-submit
  //   Covers BOTH the Fullscreen API (Esc) and browser fullscreen (F11), the
  //   latter via a viewport-size heuristic since F11 fires no fullscreenchange.
  useEffect(() => {
    if (phase !== "questions" || !attemptId) return;

    // Browser (F11) fullscreen is reported by the display-mode media query,
    // which also emits a change event on F11. The Fullscreen API (Esc) is
    // separate. Size compare is a last resort, guarded (screen.* can be 0).
    const fsMql = window.matchMedia("(display-mode: fullscreen)");
    const isViewportFs = () =>
      !!document.fullscreenElement ||
      fsMql.matches ||
      (screen.height > 0 &&
        window.innerHeight >= screen.height - 3 &&
        window.innerWidth >= screen.width - 3);

    fsActive.current = isViewportFs();

    const onVis = () => {
      if (suppressProctor.current || !document.hidden) return;
      recordProctorEvent({ attemptId, type: "tab" }).catch(() => {});
      flash("Switching tabs isn’t allowed — submitting your exam.");
      autoSubmitRef.current();
    };

    const onFsExit = () => {
      recordProctorEvent({ attemptId, type: "fullscreen" }).catch(() => {});
      fsExitCount.current += 1;
      if (fsExitCount.current >= 2) {
        flash("You left fullscreen twice — submitting your exam.");
        autoSubmitRef.current();
      } else {
        flash("You left fullscreen. Leaving again will submit your exam.");
      }
    };

    // Recompute fullscreen state; fire once on a true→false transition.
    const reconcile = () => {
      const active = isViewportFs();
      setIsFs(active);
      if (fsActive.current && !active && !suppressProctor.current) onFsExit();
      fsActive.current = active;
    };

    const onKey = (e: KeyboardEvent) => {
      // F11 toggles browser fullscreen natively; reconcile after it settles.
      if (e.key === "F11") setTimeout(reconcile, 150);
    };

    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", reconcile);
    fsMql.addEventListener("change", reconcile);
    window.addEventListener("resize", reconcile);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", reconcile);
      fsMql.removeEventListener("change", reconcile);
      window.removeEventListener("resize", reconcile);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, attemptId, flash]);

  // ---- Answer: update locally, then persist (server marks correctness) ----
  // Network failures queue the answer and raise a non-blocking "reconnecting"
  // banner; the queue flushes automatically when the connection returns, so a
  // dropped connection never loses the student's progress.
  const persist = useCallback(
    (questionId: string, optionIndex: number) => {
      if (!attemptId) return;
      saveAnswer({ attemptId, questionId, selectedOptionIndex: optionIndex })
        .then(() => {
          // Reached the server (ok or a rule rejection like section-expired):
          // either way it's not a connection problem, so clear the queued entry.
          pendingSaves.current.delete(questionId);
          if (pendingSaves.current.size === 0) setConnLost(false);
        })
        .catch(() => {
          pendingSaves.current.set(questionId, optionIndex);
          setConnLost(true);
        });
    },
    [attemptId]
  );

  const choose = useCallback(
    (questionId: string, optionIndex: number) => {
      setAnswers((a) => ({ ...a, [questionId]: optionIndex }));
      persist(questionId, optionIndex);
    },
    [persist]
  );

  // Retry queued saves the moment the connection returns.
  useEffect(() => {
    const onOnline = () => {
      if (pendingSaves.current.size === 0) {
        setConnLost(false);
        return;
      }
      for (const [qid, idx] of pendingSaves.current) persist(qid, idx);
    };
    const onOffline = () => setConnLost(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [persist]);

  const finishExam = useCallback(async () => {
    if (!attemptId || submitting) return;
    suppressProctor.current = true; // don't let our own exitFullscreen re-trigger
    setSubmitting(true);
    const res = await submitAttempt({ attemptId });
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (res.ok) {
      router.push(`/exam/${id}/result?attempt=${attemptId}`);
    } else {
      suppressProctor.current = false;
      setLoadError(res.error);
      setSubmitting(false);
    }
  }, [attemptId, submitting, router, id]);
  autoSubmitRef.current = finishExam;

  const advanceSection = useCallback(() => {
    if (si + 1 < blocks.length) {
      const next = blocks[si + 1];
      setSi((n) => n + 1);
      setQi(0);
      setDeadlineMs(null);
      setPhase("intro");
      if (attemptId && next) {
        enterSectionIntro({ attemptId, sectionId: next.id }).catch(() => {});
      }
    } else {
      finishExam();
    }
  }, [si, blocks, attemptId, finishExam]);

  // ---- Section countdown: wall-clock against the SERVER deadline ----
  useEffect(() => {
    if (phase !== "questions" || deadlineMs == null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase, deadlineMs]);

  useEffect(() => {
    if (phase === "questions" && deadlineMs != null && now >= deadlineMs) {
      advanceSection();
    }
  }, [phase, deadlineMs, now, advanceSection]);

  function beginSection() {
    if (!block || !attemptId) return;
    // 1) Request fullscreen SYNCHRONOUSLY — it needs the click's user gesture,
    //    so it must happen before any await.
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen()
        .then(() => setIsFs(true))
        .catch(() => setIsFs(false));
    }
    // 2) Start immediately with an optimistic deadline (feels instant)…
    fsExitCount.current = 0;
    suppressProctor.current = false;
    setDeadlineMs(Date.now() + block.timeLimitMinutes * 60_000);
    setNow(Date.now());
    setPhase("questions");
    // 3) …then reconcile with the authoritative server deadline.
    beginSectionAction({ attemptId, sectionId: block.id }).then((res) => {
      if (res.ok && res.data) setDeadlineMs(res.data.deadline);
    });
  }

  function toggleFs() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  if (submitting) {
    return (
      <main className="grid min-h-dvh place-items-center bg-canvas px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 size={28} className="animate-spin text-indigo" />
          <p className="text-sm font-medium text-sumi">
            Submitting your exam…
          </p>
          <p className="text-xs text-tertiary">Scoring your answers.</p>
        </div>
      </main>
    );
  }
  if (loadError) {
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <p className="text-secondary">{loadError}</p>
      </main>
    );
  }
  if (!room || !block) {
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <p className="text-secondary">Loading exam…</p>
      </main>
    );
  }

  // ---------- SECTION INTRO ----------
  const isFlat = room.category !== "JLPT";
  const introGlyph = isFlat
    ? CATEGORY_META[room.category].glyph
    : SECTION_KANJI[block.questionType];
  if (phase === "intro") {
    return (
      <main className="paper-grid paper-grid-lg grid min-h-dvh place-items-center px-6">
        <div className="w-full max-w-md text-center rise">
          <div className="mx-auto genko-cell h-24 w-24">
            <span className="font-[family-name:var(--font-display)] text-5xl font-bold text-indigo">
              {introGlyph}
            </span>
          </div>
          <p className="mt-6 font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.2em] text-tertiary">
            {isFlat ? CATEGORY_META[room.category].label : `Section ${si + 1} of ${blocks.length}`}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-sumi">
            {isFlat ? room.title : block.name}
          </h1>
          <div className="mx-auto mt-6 flex max-w-xs items-stretch justify-center divide-x divide-line rounded-lg border border-line bg-washi">
            <div className="flex-1 px-4 py-3">
              <div className="font-[family-name:var(--font-mono)] text-xl font-semibold text-indigo">
                {block.questions.length}
              </div>
              <div className="text-xs text-tertiary">questions</div>
            </div>
            <div className="flex-1 px-4 py-3">
              <div className="font-[family-name:var(--font-mono)] text-xl font-semibold text-indigo">
                {block.timeLimitMinutes}′
              </div>
              <div className="text-xs text-tertiary">on the clock</div>
            </div>
            <div className="flex-1 px-4 py-3">
              <div className="font-[family-name:var(--font-mono)] text-xl font-semibold text-indigo">
                {block.passThreshold}
              </div>
              <div className="text-xs text-tertiary">to pass</div>
            </div>
          </div>
          <p className="mt-5 text-sm text-secondary">
            The timer starts when you begin and cannot be paused. Finishing or
            running out of time moves you on for good.
          </p>
          <button onClick={beginSection} className="btn btn-primary mt-6">
            Begin {block.name} <ChevronRight size={16} />
          </button>
        </div>
      </main>
    );
  }

  // ---------- QUESTIONS ----------
  const q = block.questions[qi];
  const timeLeft =
    deadlineMs != null ? Math.max(0, Math.round((deadlineMs - now) / 1000)) : 0;
  const critical = timeLeft <= 120;
  const isListening = block.questionType === "listening";
  const answeredCount = Object.keys(answers).filter((k) =>
    block.questions.some((x) => x.id === k)
  ).length;

  return (
    <main className="flex min-h-dvh flex-col">
      {warning && (
        <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-hanko px-4 py-2 text-sm font-medium text-washi">
          <AlertTriangle size={15} /> {warning}
        </div>
      )}

      {/* Non-blocking mid-exam connection banner (answers are kept locally). */}
      {connLost && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2 bg-kinari px-4 py-2 text-center text-sm font-medium text-white shadow-lg">
          <Loader2 size={14} className="animate-spin shrink-0" />
          Connection lost — reconnecting… your answers are saved on this device
          and will sync automatically.
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <ExamBadge category={room.category} level={room.level} size="sm" />
            <div className="leading-tight">
              <div className="text-sm font-semibold text-sumi">
                {isFlat ? room.title : block.name}
              </div>
              <div className="font-[family-name:var(--font-mono)] text-xs text-tertiary">
                {isFlat
                  ? CATEGORY_META[room.category].label
                  : `Section ${si + 1}/${blocks.length}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleFs}
              className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-secondary transition-colors hover:border-indigo hover:text-indigo"
              title={isFs ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFs ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
            <div
              className={clsx(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 font-[family-name:var(--font-mono)] text-lg font-semibold tabular-nums",
                critical
                  ? "border-hanko timer-critical"
                  : "border-line-strong text-indigo"
              )}
              role="timer"
              aria-label={`Time remaining ${fmt(timeLeft)}`}
            >
              {fmt(timeLeft)}
            </div>
          </div>
        </div>

        {/* question navigator grid — one square per question */}
        <div className="border-t border-line bg-washi-deep/30">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-1.5 px-5 py-2.5">
            {block.questions.map((qq, idx) => {
              const state =
                idx === qi
                  ? "current"
                  : flagged[qq.id]
                    ? "flagged"
                    : answers[qq.id] != null
                      ? "answered"
                      : "empty";
              return (
                <button
                  key={qq.id}
                  onClick={() => setQi(idx)}
                  className="q-square h-7 w-7"
                  data-state={state}
                  aria-label={`Question ${idx + 1}${
                    answers[qq.id] != null ? ", answered" : ""
                  }`}
                  title={`Question ${idx + 1}`}
                >
                  {flagged[qq.id] && (
                    <Flag
                      size={10}
                      className="absolute right-0.5 top-0.5 z-10 text-kinari"
                    />
                  )}
                </button>
              );
            })}
            <span className="ml-auto font-[family-name:var(--font-mono)] text-xs text-tertiary">
              {answeredCount}/{block.questions.length} answered
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
        <div key={q.id} className="rise">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-[family-name:var(--font-mono)] text-sm text-tertiary">
              Question {qi + 1}
            </span>
            <button
              onClick={() => setFlagged((f) => ({ ...f, [q.id]: !f[q.id] }))}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                flagged[q.id]
                  ? "border-kinari text-kinari"
                  : "border-line-strong text-secondary hover:border-kinari hover:text-kinari"
              )}
            >
              <Flag size={12} /> {flagged[q.id] ? "Flagged" : "Flag"}
            </button>
          </div>

          {isListening && q.promptAudioScript && (
            <div className="mb-5 rounded-lg border border-line bg-washi-deep/40 px-4 py-4">
              <SpeakButton
                text={`${q.promptText} ${q.promptAudioScript} ${q.promptText}`}
                transcript={`${q.promptText}\n\n${q.promptAudioScript}`}
                playLimit={q.playLimit}
              />
            </div>
          )}

          {q.passage && (
            <figure className="mb-5 rounded-lg border border-line bg-washi-deep/40 px-5 py-4">
              <figcaption className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-tertiary">
                <span className="genko-cell h-5 w-5" aria-hidden>
                  <span className="font-[family-name:var(--font-display)] text-[0.6rem] font-bold text-indigo">
                    読
                  </span>
                </span>
                Passage
              </figcaption>
              <p className="text-[0.975rem] leading-loose text-sumi">
                {q.passage}
              </p>
            </figure>
          )}

          <h2 className="font-[family-name:var(--font-display)] text-xl leading-relaxed text-sumi sm:text-2xl">
            {q.promptText}
          </h2>

          <ul className="mt-6 space-y-3">
            {q.options.map((opt, oi) => {
              const chosen = answers[q.id] === oi;
              return (
                <li key={oi}>
                  <button
                    onClick={() => choose(q.id, oi)}
                    className={clsx(
                      "flex w-full items-center gap-4 rounded-lg border px-4 py-3.5 text-left transition-all",
                      chosen
                        ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_7%,transparent)]"
                        : "border-line-strong hover:border-indigo hover:bg-washi-deep/40"
                    )}
                  >
                    <span
                      className={clsx(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-lg border font-[family-name:var(--font-mono)] text-sm font-semibold transition-colors",
                        chosen
                          ? "border-indigo bg-indigo text-washi"
                          : "border-line-strong text-secondary"
                      )}
                    >
                      {chosen ? <Check size={16} /> : oi + 1}
                    </span>
                    <span className="text-[1.05rem] text-sumi">{opt}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-5">
          <button
            onClick={() => setQi((n) => Math.max(0, n - 1))}
            disabled={qi === 0}
            className="btn btn-ghost"
          >
            <ChevronLeft size={16} /> Previous
          </button>

          {qi + 1 < block.questions.length ? (
            <button onClick={() => setQi((n) => n + 1)} className="btn btn-primary">
              Next <ChevronRight size={16} />
            </button>
          ) : si + 1 < blocks.length ? (
            <button onClick={advanceSection} className="btn btn-primary">
              Finish section <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={finishExam}
              disabled={submitting}
              className="btn btn-primary"
            >
              {submitting ? "Submitting…" : "Submit exam"} <Check size={16} />
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
