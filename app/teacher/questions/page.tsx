"use client";

import { useEffect, useState } from "react";
import { Plus, Check, Info, Circle, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { LevelBadge } from "@/components/Badges";
import { Spinner } from "@/components/States";
import { SpeakButton } from "@/components/SpeakButton";
import { LEVELS, SECTION_KANJI } from "@/lib/mock";
import { createQuestion, updateQuestion, listMyQuestions } from "@/lib/actions";
import type { Level, Question, QuestionType } from "@/lib/types";

const TYPES: QuestionType[] = ["vocab", "grammar", "reading", "listening"];
const TYPE_LABEL: Record<QuestionType, string> = {
  vocab: "Vocabulary",
  grammar: "Grammar",
  reading: "Reading",
  listening: "Listening",
};

function blank(): Question {
  return {
    id: "new",
    level: "N3",
    category: "JLPT",
    sectionType: "vocab",
    createdBy: "You",
    promptText: "",
    options: ["", "", "", ""],
    correctOptionIndex: 0,
    points: 4,
  };
}

export default function QuestionBank() {
  const [levelFilter, setLevelFilter] = useState<Level | "all">("all");
  const [typeFilter, setTypeFilter] = useState<QuestionType | "all">("all");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedId, setSelectedId] = useState<string>("new");
  const [draft, setDraft] = useState<Question>(blank());
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setQuestions(await listMyQuestions());
  }
  useEffect(() => {
    (async () => {
      try {
        await reload();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const list = questions.filter(
    (q) =>
      (levelFilter === "all" || q.level === levelFilter) &&
      (typeFilter === "all" || q.sectionType === typeFilter)
  );

  async function save() {
    setSaving(true);
    setError(null);
    const payload = {
      level: draft.level,
      sectionType: draft.sectionType,
      promptText: draft.promptText,
      promptAudioScript: draft.promptAudioScript,
      passage: draft.passage,
      options: draft.options,
      correctOptionIndex: draft.correctOptionIndex,
      points: draft.points,
      playLimit: draft.playLimit ?? null,
    };
    const res =
      selectedId === "new"
        ? await createQuestion(payload)
        : await updateQuestion({ ...payload, id: selectedId });
    if (res.ok) {
      setSaved(true);
      if (res.data && selectedId === "new") setSelectedId(res.data.id);
      await reload();
    } else {
      setError(res.error);
    }
    setSaving(false);
  }

  function select(q: Question) {
    setDraft(q);
    setSelectedId(q.id);
    setSaved(false);
  }
  function startNew() {
    const b = blank();
    setDraft(b);
    setSelectedId("new");
    setSaved(false);
  }
  function patch(p: Partial<Question>) {
    setDraft((d) => ({ ...d, ...p }));
    setSaved(false);
  }
  function setOption(i: number, val: string) {
    setDraft((d) => {
      const opts = [...d.options] as Question["options"];
      opts[i] = val;
      return { ...d, options: opts };
    });
    setSaved(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="Question bank"
        lede="Author items tagged by level and section. Listening items carry a Japanese script read aloud by the browser at exam time."
      >
        <button className="btn btn-primary" onClick={startNew}>
          <Plus size={16} /> New question
        </button>
      </PageHead>

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* list */}
        <div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(["all", ...LEVELS] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLevelFilter(l)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  levelFilter === l
                    ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_8%,transparent)] text-indigo"
                    : "border-line-strong text-secondary hover:border-indigo"
                }`}
              >
                {l === "all" ? "All levels" : l}
              </button>
            ))}
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(["all", ...TYPES] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  typeFilter === t
                    ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_8%,transparent)] text-indigo"
                    : "border-line-strong text-secondary hover:border-indigo"
                }`}
              >
                {t === "all" ? "All types" : TYPE_LABEL[t]}
              </button>
            ))}
          </div>

          <Panel>
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {list.map((q) => (
                <li key={q.id}>
                  <button
                    onClick={() => select(q)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                      selectedId === q.id
                        ? "bg-[color-mix(in_srgb,var(--color-indigo)_7%,transparent)]"
                        : "hover:bg-washi-deep/40"
                    }`}
                  >
                    <span className="genko-cell mt-0.5 h-7 w-7 shrink-0" aria-hidden>
                      <span className="font-[family-name:var(--font-display)] text-[0.7rem] font-bold text-indigo">
                        {SECTION_KANJI[q.sectionType]}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="mb-0.5 flex items-center gap-2">
                        <LevelBadge level={q.level} size="sm" />
                        <span className="text-xs capitalize text-tertiary">
                          {TYPE_LABEL[q.sectionType]}
                        </span>
                      </span>
                      <span className="line-clamp-2 text-sm text-sumi">
                        {q.promptText}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              {loading ? (
                <li className="grid place-items-center px-4 py-10">
                  <Spinner size={22} className="text-indigo" />
                </li>
              ) : (
                list.length === 0 && (
                  <li className="px-4 py-10 text-center text-sm text-tertiary">
                    No questions match these filters.
                  </li>
                )
              )}
            </ul>
          </Panel>
        </div>

        {/* editor */}
        <Panel
          title={selectedId === "new" ? "New question" : "Edit question"}
          action={
            <button
              className="btn btn-primary !px-3 !py-1.5 text-sm"
              onClick={save}
              disabled={saving}
            >
              {saved ? <Check size={15} /> : null}
              {saving ? "Saving…" : saved ? "Saved" : "Save"}
            </button>
          }
        >
          <div className="space-y-5 p-5">
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Level
                </span>
                <select
                  className="field"
                  value={draft.level}
                  onChange={(e) => patch({ level: e.target.value as Level })}
                >
                  {LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Section
                </span>
                <select
                  className="field"
                  value={draft.sectionType}
                  onChange={(e) =>
                    patch({ sectionType: e.target.value as QuestionType })
                  }
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Points
                </span>
                <input
                  type="number"
                  className="field font-[family-name:var(--font-mono)]"
                  value={draft.points}
                  onChange={(e) => patch({ points: Number(e.target.value) })}
                />
              </label>
            </div>

            {draft.sectionType === "reading" && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Reading passage
                </span>
                <textarea
                  className="field min-h-24 leading-relaxed"
                  value={draft.passage ?? ""}
                  onChange={(e) => patch({ passage: e.target.value })}
                  placeholder="本文をここに入力してください。"
                />
              </label>
            )}

            {draft.sectionType === "listening" && (
              <div className="rounded-lg border border-line bg-washi-deep/40 p-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-tertiary">
                    Listening script (Japanese) — read aloud at exam time
                  </span>
                  <textarea
                    className="field min-h-24 leading-relaxed"
                    value={draft.promptAudioScript ?? ""}
                    onChange={(e) => patch({ promptAudioScript: e.target.value })}
                    placeholder="男：明日、映画を見に行きませんか。 女：…"
                  />
                </label>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <SpeakButton
                    text={draft.promptAudioScript || "スクリプトを入力してください"}
                    transcript={draft.promptAudioScript || undefined}
                    variant="soft"
                  />
                  <label className="flex items-center gap-2 text-xs text-secondary">
                    Replays allowed
                    <input
                      type="number"
                      min={1}
                      className="field w-16 text-center font-[family-name:var(--font-mono)]"
                      value={draft.playLimit ?? 1}
                      onChange={(e) => patch({ playLimit: Number(e.target.value) })}
                    />
                  </label>
                </div>
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-secondary">
                  <Info size={14} className="mt-px shrink-0 text-indigo-haze" />
                  Browser TTS voice quality for Japanese varies by OS and
                  browser. Fine for a mock; swap for a cloud TTS voice before a
                  graded sitting.
                </p>
              </div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-tertiary">
                Question prompt
              </span>
              <textarea
                className="field min-h-16 leading-relaxed"
                value={draft.promptText}
                onChange={(e) => patch({ promptText: e.target.value })}
                placeholder="問題文を入力…"
              />
            </label>

            <div>
              <span className="mb-2 block text-xs font-medium text-tertiary">
                Options — mark the correct one
              </span>
              <div className="space-y-2">
                {draft.options.map((opt, i) => {
                  const correct = draft.correctOptionIndex === i;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                        correct
                          ? "border-matcha bg-[color-mix(in_srgb,var(--color-matcha)_9%,transparent)]"
                          : "border-line"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => patch({ correctOptionIndex: i })}
                        className={correct ? "text-matcha-deep" : "text-tertiary"}
                        aria-label={`Mark option ${i + 1} correct`}
                      >
                        {correct ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <Circle size={18} />
                        )}
                      </button>
                      <span className="w-5 text-center font-[family-name:var(--font-mono)] text-xs text-tertiary">
                        {i + 1}
                      </span>
                      <input
                        className="flex-1 bg-transparent px-1 py-1 text-sm text-sumi outline-none placeholder:text-sumi-faint"
                        value={opt}
                        onChange={(e) => setOption(i, e.target.value)}
                        placeholder={`Option ${i + 1}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-hanko/40 bg-[color-mix(in_srgb,var(--color-hanko)_10%,#fff)] px-3 py-2 text-sm text-hanko-deep"
              >
                <AlertTriangle size={15} /> {error}
              </div>
            )}
            {saved && !error && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-matcha/40 bg-[color-mix(in_srgb,var(--color-matcha)_12%,var(--color-washi))] px-3 py-2 text-sm text-matcha-deep"
              >
                <Check size={15} /> Question saved to your bank.
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
