"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Plus,
  X,
  Send,
  Circle,
  CheckCircle2,
  Library,
  PencilLine,
  FileUp,
  Lock,
  AlertTriangle,
  ArrowLeft,
  FileStack,
} from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { LevelBadge } from "@/components/Badges";
import { PageLoading, EmptyState } from "@/components/States";
import { DocxImport } from "@/components/DocxImport";
import { SECTION_KANJI } from "@/lib/mock";
import type { Question, QuestionType, Section, Template } from "@/lib/types";
import type { ParsedQuestion } from "@/lib/docxParse";
import { publishExam, listTemplates, listMyQuestions } from "@/lib/actions";

const TYPE_LABEL: Record<QuestionType, string> = {
  vocab: "Vocabulary",
  grammar: "Grammar",
  reading: "Reading",
  listening: "Listening",
};

interface NewDraft {
  points: number;
  promptText: string;
  promptAudioScript: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
}

function freshDraft(): NewDraft {
  return { points: 4, promptText: "", promptAudioScript: "", options: ["", "", "", ""], correctOptionIndex: 0 };
}

export default function BuildJlptExam() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [bank, setBank] = useState<Question[]>([]);
  const [templateId, setTemplateId] = useState<string>("");
  const template = templates.find((t) => t.id === templateId);
  const [title, setTitle] = useState("");
  const [cls, setCls] = useState("");

  // section id -> selected question ids
  const [slots, setSlots] = useState<Record<string, string[]>>({});
  // questions authored inline on this page (not yet in the shared bank)
  const [localQuestions, setLocalQuestions] = useState<Question[]>([]);
  const idCounter = useRef(0);

  const [chooserFor, setChooserFor] = useState<Section | null>(null);
  const [pickerFor, setPickerFor] = useState<Section | null>(null);
  const [newFor, setNewFor] = useState<Section | null>(null);
  const [importFor, setImportFor] = useState<Section | null>(null);
  const [importAllOpen, setImportAllOpen] = useState(false);
  const [draft, setDraft] = useState<NewDraft>(freshDraft());

  const [published, setPublished] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [tpls, qs] = await Promise.all([
          listTemplates(),
          listMyQuestions("JLPT"),
        ]);
        const jlpt = tpls.filter((t) => t.category === "JLPT");
        setTemplates(jlpt);
        setBank(qs);
        if (jlpt[0]) {
          setTemplateId(jlpt[0].id);
          setTitle(jlpt[0].name);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function publish() {
    if (!template) return;
    setPublishing(true);
    setError(null);
    try {
      const res = await publishExam({
        templateId,
        title,
        assignedClass: cls,
        status: "published",
        slots: template.sections.map((s) => ({
          sectionId: s.id,
          questionIds: (slots[s.id] ?? []).slice(0, s.questionCount),
        })),
        newQuestions: localQuestions.map((q) => ({
          tempId: q.id,
          level: q.level,
          sectionType: q.sectionType,
          promptText: q.promptText,
          promptAudioScript: q.promptAudioScript,
          passage: q.passage,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          points: q.points,
        })),
      });
      if (res.ok) setPublished(true);
      else setError(res.error);
    } catch {
      setError("Couldn't reach the server. Please refresh the page and try again.");
    } finally {
      setPublishing(false);
    }
  }

  const resolve = (id: string): Question | undefined =>
    bank.find((q) => q.id === id) ??
    localQuestions.find((q) => q.id === id);

  function reset(id: string) {
    setTemplateId(id);
    setSlots({});
    setPublished(false);
  }
  function addQ(sectionId: string, qId: string) {
    setSlots((prev) => {
      const cur = prev[sectionId] ?? [];
      if (cur.includes(qId)) return prev;
      return { ...prev, [sectionId]: [...cur, qId] };
    });
    setPublished(false);
  }
  function removeQ(sectionId: string, qId: string) {
    setSlots((prev) => ({
      ...prev,
      [sectionId]: (prev[sectionId] ?? []).filter((x) => x !== qId),
    }));
    setPublished(false);
  }

  function openChooser(s: Section) {
    setChooserFor(s);
  }
  function startNew(s: Section) {
    setChooserFor(null);
    setDraft(freshDraft());
    setNewFor(s);
  }
  function startPick(s: Section) {
    setChooserFor(null);
    setPickerFor(s);
  }
  function startImport(s: Section) {
    setChooserFor(null);
    setImportFor(s);
  }
  function saveNew() {
    if (!newFor || !template) return;
    idCounter.current += 1;
    const id = `local-q-${idCounter.current}`;
    const q: Question = {
      id,
      level: template.level,
      category: template.category,
      sectionType: newFor.questionType,
      createdBy: "You",
      promptText: draft.promptText.trim(),
      promptAudioScript:
        newFor.questionType === "listening" && draft.promptAudioScript.trim()
          ? draft.promptAudioScript.trim()
          : undefined,
      options: draft.options,
      correctOptionIndex: draft.correctOptionIndex,
      points: draft.points,
    };
    setLocalQuestions((prev) => [...prev, q]);
    addQ(newFor.id, id);
    setNewFor(null);
  }

  // Whole-exam import: route each question to the FIRST section whose type
  // matches its SECTION directive. Questions with no matching section are skipped.
  function importWholeExam(parsed: ParsedQuestion[]) {
    if (!template) return;
    const created: Question[] = [];
    const placed: Record<string, string[]> = {};
    const unplaced: string[] = [];
    for (const pq of parsed) {
      const section = pq.sectionType
        ? template.sections.find((s) => s.questionType === pq.sectionType)
        : undefined;
      if (!section) {
        unplaced.push(pq.promptText.slice(0, 40));
        continue;
      }
      idCounter.current += 1;
      const id = `local-q-${idCounter.current}`;
      const opts = [...pq.options];
      while (opts.length < 4) opts.push("");
      created.push({
        id,
        level: template.level,
        category: template.category,
        sectionType: section.questionType,
        createdBy: "You",
        promptText: pq.promptText,
        promptAudioScript:
          section.questionType === "listening" ? pq.promptAudioScript : undefined,
        passage: section.questionType === "reading" ? pq.passage : undefined,
        options: opts.slice(0, 4) as [string, string, string, string],
        correctOptionIndex: pq.correctOptionIndex,
        points: pq.points ?? 4,
      });
      (placed[section.id] ??= []).push(id);
    }
    setLocalQuestions((prev) => [...prev, ...created]);
    setSlots((prev) => {
      const next = { ...prev };
      for (const [sid, ids] of Object.entries(placed))
        next[sid] = [...(next[sid] ?? []), ...ids];
      return next;
    });
    setPublished(false);
    setImportAllOpen(false);
    setError(
      unplaced.length
        ? `${created.length} question(s) placed. ${unplaced.length} had no matching section (check their SECTION: line) and were skipped.`
        : null
    );
  }

  function importInto(section: Section, parsed: ParsedQuestion[]) {
    if (!template) return;
    const created: Question[] = parsed.map((p) => {
      idCounter.current += 1;
      const opts = [...p.options];
      while (opts.length < 4) opts.push("");
      return {
        id: `local-q-${idCounter.current}`,
        level: template.level,
        category: template.category,
        sectionType: section.questionType,
        createdBy: "You",
        promptText: p.promptText,
        promptAudioScript:
          section.questionType === "listening" ? p.promptAudioScript : undefined,
        passage: section.questionType === "reading" ? p.passage : undefined,
        options: opts.slice(0, 4) as [string, string, string, string],
        correctOptionIndex: p.correctOptionIndex,
        points: p.points ?? 4,
      };
    });
    setLocalQuestions((prev) => [...prev, ...created]);
    setSlots((prev) => ({
      ...prev,
      [section.id]: [...(prev[section.id] ?? []), ...created.map((q) => q.id)],
    }));
    setPublished(false);
    setImportFor(null);
  }

  const draftValid =
    draft.promptText.trim() !== "" &&
    draft.options.every((o) => o.trim() !== "");

  if (loading) return <PageLoading label="Loading templates…" />;
  if (!template) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Link
          href="/teacher/build"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
        >
          <ArrowLeft size={15} /> Test categories
        </Link>
        <EmptyState
          icon={FileStack}
          title="No JLPT templates yet"
          message="JLPT exams are built from a level template (sections, timing, thresholds). Ask an administrator to create one first."
        />
      </div>
    );
  }

  const filled = template.sections.reduce(
    (n, s) => n + Math.min((slots[s.id] ?? []).length, s.questionCount),
    0
  );
  const target = template.sections.reduce((n, s) => n + s.questionCount, 0);
  const ready = template.sections.every((s) => (slots[s.id] ?? []).length > 0);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link
        href="/teacher/build"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
      >
        <ArrowLeft size={15} /> Test categories
      </Link>
      <PageHead
        title="Build a JLPT exam"
        lede="Pick a level template and fill each section's slots — from the bank, by writing a question, or by importing a .docx. Publishing goes live immediately, no admin approval."
      >
        <button className="btn btn-ghost" onClick={() => setImportAllOpen(true)}>
          <FileUp size={15} /> Import .docx
        </button>
        <button
          className="btn btn-primary"
          disabled={!ready || publishing}
          onClick={publish}
        >
          <Send size={15} /> {publishing ? "Publishing…" : "Publish"}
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
      {published && (
        <div
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg border border-matcha/40 bg-[color-mix(in_srgb,var(--color-matcha)_12%,var(--color-washi))] px-4 py-3 text-sm text-matcha-deep"
        >
          <Check size={16} /> “{title}” is now live for {cls}. Students will see
          it in Available exams.
        </div>
      )}

      <Panel title="Exam details" className="mt-6">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Template
            </span>
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => reset(t.id)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    templateId === t.id
                      ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_8%,transparent)] text-indigo"
                      : "border-line-strong text-secondary hover:border-indigo"
                  }`}
                >
                  <LevelBadge level={t.level} size="sm" />
                  {t.name}
                </button>
              ))}
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Exam title
            </span>
            <input
              className="field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Assign to class
            </span>
            <input
              className="field"
              value={cls}
              onChange={(e) => setCls(e.target.value)}
            />
          </label>
        </div>
      </Panel>

      <Panel
        title="Section slots"
        className="mt-6"
        action={
          <span className="font-[family-name:var(--font-mono)] text-xs text-secondary">
            {filled}/{target} slots filled
          </span>
        }
      >
        <ul className="divide-y divide-line">
          {template.sections.map((s) => {
            const chosen = (slots[s.id] ?? [])
              .map((id) => resolve(id))
              .filter(Boolean) as Question[];
            return (
              <li key={s.id} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="genko-cell h-8 w-8" aria-hidden>
                      <span className="font-[family-name:var(--font-display)] text-sm font-bold text-indigo">
                        {SECTION_KANJI[s.questionType]}
                      </span>
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-sumi">
                        {s.name}
                      </div>
                      <div className="font-[family-name:var(--font-mono)] text-xs text-tertiary">
                        {chosen.length}/{s.questionCount} · {s.timeLimitMinutes}{" "}
                        min · pass ≥ {s.passThreshold}
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn btn-ghost !px-3 !py-1.5 text-sm"
                    onClick={() => openChooser(s)}
                  >
                    <Plus size={15} /> Add
                  </button>
                </div>

                {/* slot squares — empty ones are clickable */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Array.from({ length: s.questionCount }).map((_, i) => {
                    const done = i < chosen.length;
                    if (done) {
                      return (
                        <span
                          key={i}
                          className="q-square h-7 w-7"
                          data-state="answered"
                        >
                          <span className="q-ink" />
                        </span>
                      );
                    }
                    return (
                      <button
                        key={i}
                        onClick={() => openChooser(s)}
                        className="q-square grid h-7 w-7 place-items-center text-tertiary transition-colors hover:border-indigo hover:text-indigo"
                        data-state="empty"
                        aria-label={`Fill slot ${i + 1} of ${s.name}`}
                        title="Add a question to this slot"
                      >
                        <Plus size={12} className="relative z-10" />
                      </button>
                    );
                  })}
                </div>

                {chosen.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {chosen.map((q) => (
                      <li
                        key={q.id}
                        className="flex items-center gap-2 rounded-lg border border-line bg-washi-deep/30 px-3 py-2"
                      >
                        {q.id.startsWith("local-q-") && (
                          <span
                            className="rounded-lg bg-[color-mix(in_srgb,var(--color-indigo)_10%,transparent)] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-indigo"
                            title="Authored on this page"
                          >
                            new
                          </span>
                        )}
                        <span className="line-clamp-1 flex-1 text-sm text-sumi">
                          {q.promptText}
                        </span>
                        <button
                          onClick={() => removeQ(s.id, q.id)}
                          className="text-tertiary hover:text-hanko"
                          aria-label="Remove"
                        >
                          <X size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {/* ---- Chooser: pick from bank / write new / import docx ---- */}
      {chooserFor && (
        <Modal onClose={() => setChooserFor(null)} title={`Add to ${chooserFor.name}`}>
          <div className="grid gap-3 p-5 sm:grid-cols-3">
            <button
              onClick={() => startPick(chooserFor)}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <Library size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                Pick from bank
              </span>
              <span className="text-sm text-secondary">
                Choose an existing {template.level} {chooserFor.name} question.
              </span>
            </button>
            <button
              onClick={() => startNew(chooserFor)}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <PencilLine size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                New question
              </span>
              <span className="text-sm text-secondary">
                Write one now — level and section are locked to this slot.
              </span>
            </button>
            <button
              onClick={() => startImport(chooserFor)}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <FileUp size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                Import .docx
              </span>
              <span className="text-sm text-secondary">
                Bulk-add questions from a Word document into this section.
              </span>
            </button>
          </div>
        </Modal>
      )}

      {/* ---- Pick from bank ---- */}
      {pickerFor && (
        <Modal
          onClose={() => setPickerFor(null)}
          title={`Add to ${pickerFor.name}`}
          bodyClass="overflow-y-auto"
        >
          <ul className="divide-y divide-line">
            {bank.filter(
              (q) =>
                q.level === template.level &&
                q.sectionType === pickerFor.questionType
            ).map((q) => {
              const already = (slots[pickerFor.id] ?? []).includes(q.id);
              return (
                <li key={q.id}>
                  <button
                    disabled={already}
                    onClick={() => {
                      addQ(pickerFor.id, q.id);
                      setPickerFor(null);
                    }}
                    className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-washi-deep/40 disabled:opacity-45"
                  >
                    {already ? (
                      <Check size={16} className="mt-0.5 text-matcha-deep" />
                    ) : (
                      <Circle size={16} className="mt-0.5 text-tertiary" />
                    )}
                    <span className="flex-1 text-sm text-sumi">
                      {q.promptText}
                    </span>
                  </button>
                </li>
              );
            })}
            {bank.filter(
              (q) =>
                q.level === template.level &&
                q.sectionType === pickerFor.questionType
            ).length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-tertiary">
                No {template.level} {TYPE_LABEL[pickerFor.questionType]}{" "}
                questions in the bank yet — use “New question”.
              </li>
            )}
          </ul>
        </Modal>
      )}

      {/* ---- Import .docx into ONE section ---- */}
      {importFor && (
        <Modal
          onClose={() => setImportFor(null)}
          title={`Import into ${importFor.name}`}
          bodyClass="overflow-y-auto"
        >
          <DocxImport onImport={(qs) => importInto(importFor, qs)} />
        </Modal>
      )}

      {/* ---- Import a WHOLE exam (routed by SECTION) ---- */}
      {importAllOpen && (
        <Modal
          onClose={() => setImportAllOpen(false)}
          title="Import a full JLPT exam"
          bodyClass="overflow-y-auto"
        >
          <DocxImport
            templateHref="/templates/jlpt-import-template.docx"
            hint={
              <>
                Each question needs a{" "}
                <code className="rounded bg-washi-deep px-1">SECTION:</code> line
                (vocab / grammar / reading / listening) — it&rsquo;s routed to the
                matching section. Mark the answer with{" "}
                <code className="rounded bg-washi-deep px-1">*</code> or{" "}
                <code className="rounded bg-washi-deep px-1">ANSWER:</code>.
              </>
            }
            onImport={importWholeExam}
          />
        </Modal>
      )}

      {/* ---- New question, inline ---- */}
      {newFor && (
        <Modal
          onClose={() => setNewFor(null)}
          title={`New ${newFor.name} question`}
          bodyClass="overflow-y-auto"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setNewFor(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={saveNew}
                disabled={!draftValid}
              >
                <Check size={15} /> Save &amp; fill slot
              </button>
            </>
          }
        >
          <div className="space-y-5 p-5">
            {/* locked context */}
            <div className="flex flex-wrap gap-3">
              <LockedField label="Level">
                <LevelBadge level={template.level} size="sm" />
                <span className="text-sm font-medium text-sumi">
                  {template.level}
                </span>
              </LockedField>
              <LockedField label="Section">
                <span className="genko-cell h-6 w-6" aria-hidden>
                  <span className="font-[family-name:var(--font-display)] text-[0.6rem] font-bold text-indigo">
                    {SECTION_KANJI[newFor.questionType]}
                  </span>
                </span>
                <span className="text-sm font-medium text-sumi">
                  {newFor.name}
                </span>
              </LockedField>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Points
                </span>
                <input
                  type="number"
                  className="field w-24 font-[family-name:var(--font-mono)]"
                  value={draft.points}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, points: Number(e.target.value) }))
                  }
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-tertiary">
                Question prompt
              </span>
              <textarea
                className="field min-h-20 leading-relaxed"
                value={draft.promptText}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, promptText: e.target.value }))
                }
                placeholder="問題文を入力…"
              />
            </label>

            {newFor?.questionType === "listening" && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-tertiary">
                  Listening audio script （読み上げ） — spoken aloud in the exam
                </span>
                <textarea
                  className="field min-h-20 leading-relaxed"
                  value={draft.promptAudioScript}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, promptAudioScript: e.target.value }))
                  }
                  placeholder="会話文を入力…（例）男：… 女：…"
                />
              </label>
            )}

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
                        onClick={() =>
                          setDraft((d) => ({ ...d, correctOptionIndex: i }))
                        }
                        className={correct ? "text-matcha-deep" : "text-tertiary"}
                        aria-label={`Mark option ${i + 1} correct`}
                        aria-pressed={correct}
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
                        onChange={(e) =>
                          setDraft((d) => {
                            const options = [...d.options] as NewDraft["options"];
                            options[i] = e.target.value;
                            return { ...d, options };
                          })
                        }
                        placeholder={`Option ${i + 1}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---- Small local helpers ---- */

function Modal({
  title,
  onClose,
  children,
  footer,
  bodyClass = "",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  bodyClass?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-sumi/40" onClick={onClose} />
      <div className="ledger relative flex max-h-[85vh] w-full max-w-lg flex-col bg-washi rise">
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="font-[family-name:var(--font-display)] font-bold text-sumi">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-tertiary hover:text-sumi"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>
        <div className={`min-h-0 flex-1 ${bodyClass}`}>{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

function LockedField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="block">
      <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-tertiary">
        <Lock size={10} /> {label}
      </span>
      <div className="flex h-[42px] items-center gap-2 rounded-lg border border-line bg-washi-deep/50 px-3">
        {children}
      </div>
    </div>
  );
}
