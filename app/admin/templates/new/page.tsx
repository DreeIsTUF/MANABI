"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, GripVertical, Clock, Check, AlertTriangle } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { LevelBadge } from "@/components/Badges";
import { LEVELS, LEVEL_META, SECTION_KANJI } from "@/lib/mock";
import { createTemplate } from "@/lib/actions";
import type { Level, QuestionType } from "@/lib/types";

interface Draft {
  name: string;
  timeLimitMinutes: number;
  questionCount: number;
  passThreshold: number;
  questionType: QuestionType;
}

const TYPE_LABEL: Record<QuestionType, string> = {
  vocab: "Vocabulary",
  grammar: "Grammar",
  reading: "Reading",
  listening: "Listening",
};

const STARTERS: Record<Level, Draft[]> = {
  N5: [
    { name: "Vocabulary", timeLimitMinutes: 20, questionCount: 12, passThreshold: 19, questionType: "vocab" },
    { name: "Grammar & Reading", timeLimitMinutes: 40, questionCount: 16, passThreshold: 19, questionType: "grammar" },
    { name: "Listening", timeLimitMinutes: 30, questionCount: 10, passThreshold: 19, questionType: "listening" },
  ],
  N4: [
    { name: "Vocabulary", timeLimitMinutes: 25, questionCount: 13, passThreshold: 19, questionType: "vocab" },
    { name: "Grammar & Reading", timeLimitMinutes: 45, questionCount: 18, passThreshold: 19, questionType: "grammar" },
    { name: "Listening", timeLimitMinutes: 35, questionCount: 11, passThreshold: 19, questionType: "listening" },
  ],
  N3: [
    { name: "Vocabulary", timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, questionType: "vocab" },
    { name: "Grammar", timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, questionType: "grammar" },
    { name: "Reading", timeLimitMinutes: 40, questionCount: 10, passThreshold: 19, questionType: "reading" },
    { name: "Listening", timeLimitMinutes: 40, questionCount: 12, passThreshold: 19, questionType: "listening" },
  ],
  N2: [
    { name: "Vocabulary", timeLimitMinutes: 35, questionCount: 15, passThreshold: 19, questionType: "vocab" },
    { name: "Grammar", timeLimitMinutes: 30, questionCount: 13, passThreshold: 19, questionType: "grammar" },
    { name: "Reading", timeLimitMinutes: 50, questionCount: 11, passThreshold: 19, questionType: "reading" },
    { name: "Listening", timeLimitMinutes: 50, questionCount: 13, passThreshold: 19, questionType: "listening" },
  ],
  N1: [
    { name: "Vocabulary", timeLimitMinutes: 35, questionCount: 16, passThreshold: 19, questionType: "vocab" },
    { name: "Grammar", timeLimitMinutes: 30, questionCount: 14, passThreshold: 19, questionType: "grammar" },
    { name: "Reading", timeLimitMinutes: 55, questionCount: 12, passThreshold: 19, questionType: "reading" },
    { name: "Listening", timeLimitMinutes: 55, questionCount: 14, passThreshold: 19, questionType: "listening" },
  ],
};

export default function NewTemplate() {
  const router = useRouter();
  const [level, setLevel] = useState<Level>("N3");
  const [name, setName] = useState("N3 Standard Mock");
  const [sections, setSections] = useState<Draft[]>(STARTERS.N3);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    const res = await createTemplate({
      level,
      name,
      sections: sections.map((s) => ({
        name: s.name,
        timeLimitMinutes: s.timeLimitMinutes,
        questionCount: s.questionCount,
        passThreshold: s.passThreshold,
        maxPoints: 60,
        questionType: s.questionType,
      })),
    });
    if (res.ok) {
      setSaved(true);
      router.push("/admin/templates");
    } else {
      setError(res.error);
      setSaving(false);
    }
  }

  function chooseLevel(l: Level) {
    setLevel(l);
    setSections(STARTERS[l]);
    setName(`${l} Standard Mock`);
    setSaved(false);
  }

  function update(i: number, patch: Partial<Draft>) {
    setSections((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
    setSaved(false);
  }
  function addSection() {
    setSections((prev) => [
      ...prev,
      { name: "New section", timeLimitMinutes: 30, questionCount: 10, passThreshold: 19, questionType: "reading" },
    ]);
    setSaved(false);
  }
  function remove(i: number) {
    setSections((prev) => prev.filter((_, idx) => idx !== i));
    setSaved(false);
  }

  const totalMin = sections.reduce((n, s) => n + s.timeLimitMinutes, 0);
  const totalQ = sections.reduce((n, s) => n + s.questionCount, 0);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <PageHead
        title="New exam template"
        lede="Define the skeleton once per level. This locks the timing and thresholds every teacher will build against."
      >
        <Link href="/admin/templates" className="btn btn-ghost">
          Cancel
        </Link>
        <button
          className="btn btn-primary"
          onClick={save}
          disabled={sections.length === 0 || saving}
        >
          {saved ? <Check size={16} /> : <Plus size={16} />}
          {saving ? "Saving…" : saved ? "Saved" : "Save template"}
        </button>
      </PageHead>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-lg border border-hanko/40 bg-[color-mix(in_srgb,var(--color-hanko)_10%,#fff)] px-4 py-3 text-sm text-hanko-deep"
        >
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* level + name */}
      <Panel title="Level & name" className="mt-6">
        <div className="p-5">
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => chooseLevel(l)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                  level === l
                    ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_8%,transparent)] text-indigo"
                    : "border-line-strong text-secondary hover:border-indigo"
                }`}
              >
                <LevelBadge level={l} size="sm" />
                <span className="font-medium">{LEVEL_META[l].blurb}</span>
              </button>
            ))}
          </div>
          <label className="mt-5 block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Template name
            </span>
            <input
              className="field max-w-md"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>
        </div>
      </Panel>

      {/* sections */}
      <Panel
        title="Sections"
        className="mt-6"
        action={
          <span className="font-[family-name:var(--font-mono)] text-xs text-secondary">
            <Clock size={12} className="mr-1 inline" />
            {totalMin} min · {totalQ} items
          </span>
        }
      >
        <ul className="divide-y divide-line">
          {sections.map((s, i) => (
            <li key={i} className="grid grid-cols-2 gap-x-3 gap-y-4 px-5 py-4 sm:grid-cols-[auto_minmax(150px,1fr)_140px_80px_80px_80px_auto] sm:items-end">
              <div className="hidden items-center gap-2 self-center text-tertiary sm:flex">
                <GripVertical size={16} />
                <span className="genko-cell h-8 w-8" aria-hidden>
                  <span className="font-[family-name:var(--font-display)] text-xs font-bold text-indigo">
                    {SECTION_KANJI[s.questionType]}
                  </span>
                </span>
              </div>
              <Field label="Section name">
                <input
                  className="field"
                  value={s.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                />
              </Field>
              <Field label="Type">
                <select
                  className="field"
                  value={s.questionType}
                  onChange={(e) =>
                    update(i, { questionType: e.target.value as QuestionType })
                  }
                >
                  {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Min">
                <input
                  type="number"
                  className="field text-center font-[family-name:var(--font-mono)]"
                  value={s.timeLimitMinutes}
                  onChange={(e) =>
                    update(i, { timeLimitMinutes: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Items">
                <input
                  type="number"
                  className="field text-center font-[family-name:var(--font-mono)]"
                  value={s.questionCount}
                  onChange={(e) =>
                    update(i, { questionCount: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Pass ≥">
                <input
                  type="number"
                  className="field text-center font-[family-name:var(--font-mono)]"
                  value={s.passThreshold}
                  onChange={(e) =>
                    update(i, { passThreshold: Number(e.target.value) })
                  }
                />
              </Field>
              <button
                onClick={() => remove(i)}
                className="grid h-10 w-10 shrink-0 place-items-center justify-self-end self-end rounded-lg text-tertiary transition-colors hover:bg-[color-mix(in_srgb,var(--color-hanko)_10%,transparent)] hover:text-hanko sm:mb-1"
                aria-label={`Remove ${s.name}`}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-5 py-3">
          <button
            onClick={addSection}
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo hover:text-indigo-ink"
          >
            <Plus size={16} /> Add section
          </button>
        </div>
      </Panel>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-tertiary">
        {label}
      </span>
      {children}
    </label>
  );
}
