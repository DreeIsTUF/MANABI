"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  AlertTriangle,
  ArrowLeft,
  GripVertical,
} from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { CategoryBadge } from "@/components/Badges";
import { DocxImport } from "@/components/DocxImport";
import { categoryFromSlug, CATEGORY_META } from "@/lib/categories";
import type { Category, Question } from "@/lib/types";
import type { ParsedQuestion } from "@/lib/docxParse";
import { publishFlatExam, listMyQuestions } from "@/lib/actions";

interface NewDraft {
  points: number;
  promptText: string;
  promptAudioScript: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
}
function freshDraft(): NewDraft {
  return {
    points: 4,
    promptText: "",
    promptAudioScript: "",
    options: ["", "", "", ""],
    correctOptionIndex: 0,
  };
}

export default function BuildFlatExam({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = use(params);
  const category = categoryFromSlug(slug);
  if (!category || category === "JLPT") notFound();
  const cat = category as Category;
  const meta = CATEGORY_META[cat];

  const [bank, setBank] = useState<Question[]>([]);
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [timeLimit, setTimeLimit] = useState(15);
  const [passPercent, setPassPercent] = useState(70);

  const [chosen, setChosen] = useState<string[]>([]); // ordered ids (bank + local)
  const [localQuestions, setLocalQuestions] = useState<Question[]>([]);
  const idCounter = useRef(0);

  const [chooserOpen, setChooserOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [draft, setDraft] = useState<NewDraft>(freshDraft());

  const [published, setPublished] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setBank(await listMyQuestions(cat));
    })();
  }, [cat]);

  const resolve = (id: string): Question | undefined =>
    bank.find((q) => q.id === id) ?? localQuestions.find((q) => q.id === id);

  function addFromBank(id: string) {
    setChosen((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setPublished(false);
  }
  function remove(id: string) {
    setChosen((prev) => prev.filter((x) => x !== id));
    setPublished(false);
  }

  function saveNew() {
    idCounter.current += 1;
    const id = `local-q-${idCounter.current}`;
    const q: Question = {
      id,
      level: "N5",
      category: cat,
      sectionType: "vocab",
      createdBy: "You",
      promptText: draft.promptText.trim(),
      promptAudioScript: draft.promptAudioScript.trim() || undefined,
      options: draft.options,
      correctOptionIndex: draft.correctOptionIndex,
      points: draft.points,
    };
    setLocalQuestions((prev) => [...prev, q]);
    setChosen((prev) => [...prev, id]);
    setNewOpen(false);
    setPublished(false);
  }

  function importQuestions(parsed: ParsedQuestion[]) {
    const created: Question[] = parsed.map((p) => {
      idCounter.current += 1;
      const opts = [...p.options];
      while (opts.length < 4) opts.push("");
      return {
        id: `local-q-${idCounter.current}`,
        level: "N5",
        category: cat,
        sectionType: "vocab",
        createdBy: "You",
        promptText: p.promptText,
        promptAudioScript: p.promptAudioScript,
        options: opts.slice(0, 4) as [string, string, string, string],
        correctOptionIndex: p.correctOptionIndex,
        points: p.points ?? 4,
      };
    });
    setLocalQuestions((prev) => [...prev, ...created]);
    setChosen((prev) => [...prev, ...created.map((q) => q.id)]);
    setImportOpen(false);
    setPublished(false);
  }

  async function publish() {
    setPublishing(true);
    setError(null);
    try {
      const res = await publishFlatExam({
        category: cat,
        title: name,
        assignedClass: cls,
        timeLimitMinutes: timeLimit,
        passPercent,
        status: "published",
        questionIds: chosen,
        newQuestions: localQuestions
          .filter((q) => chosen.includes(q.id))
          .map((q) => ({
            tempId: q.id,
            level: q.level,
            category: cat,
            sectionType: q.sectionType,
            promptText: q.promptText,
            promptAudioScript: q.promptAudioScript,
            options: q.options,
            correctOptionIndex: q.correctOptionIndex,
            points: q.points,
          })),
      });
      if (res.ok) setPublished(true);
      else setError(res.error);
    } catch {
      // e.g. a stale tab after a server restart (Server Action id changed).
      setError("Couldn't reach the server. Please refresh the page and try again.");
    } finally {
      setPublishing(false);
    }
  }

  const draftValid =
    draft.promptText.trim() !== "" &&
    draft.options.every((o) => o.trim() !== "");
  const chosenQuestions = chosen
    .map((id) => resolve(id))
    .filter(Boolean) as Question[];

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Link
        href="/teacher/build"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
      >
        <ArrowLeft size={15} /> Test categories
      </Link>
      <PageHead
        title={`Build a ${meta.label} test`}
        lede="A single timed list of questions with one overall pass mark. Add items from your bank, write them here, or import a .docx. Publishing goes live immediately."
      >
        <button
          className="btn btn-primary"
          disabled={publishing}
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
          <Check size={16} /> “{name}” is now live. Students will see it under{" "}
          {meta.label}.
        </div>
      )}

      <Panel title="Test details" className="mt-6">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <CategoryBadge category={cat} size="md" />
          <span className="text-sm font-semibold text-sumi">
            {meta.label} practice test
          </span>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Test name
            </span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. ${meta.label} — Set 1`}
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
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Time limit (minutes)
            </span>
            <input
              type="number"
              min={1}
              className="field font-[family-name:var(--font-mono)]"
              value={timeLimit}
              onChange={(e) => setTimeLimit(Number(e.target.value))}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-sumi">
              Pass mark (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              className="field font-[family-name:var(--font-mono)]"
              value={passPercent}
              onChange={(e) => setPassPercent(Number(e.target.value))}
            />
          </label>
        </div>
      </Panel>

      <Panel
        title="Questions"
        className="mt-6"
        action={
          <span className="font-[family-name:var(--font-mono)] text-xs text-secondary">
            {chosen.length} added
          </span>
        }
      >
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm text-secondary">
            {chosen.length === 0
              ? "No questions yet — add your first."
              : `${chosen.length} question${chosen.length === 1 ? "" : "s"} in this test.`}
          </p>
          <button
            className="btn btn-primary !px-3 !py-1.5 text-sm"
            onClick={() => setChooserOpen(true)}
          >
            <Plus size={15} /> Add question
          </button>
        </div>

        {chosenQuestions.length > 0 && (
          <ol className="divide-y divide-line border-t border-line">
            {chosenQuestions.map((q, i) => (
              <li key={q.id} className="flex items-center gap-3 px-5 py-3">
                <GripVertical size={15} className="shrink-0 text-sumi-faint" />
                <span className="w-6 shrink-0 font-[family-name:var(--font-mono)] text-xs text-tertiary">
                  {i + 1}
                </span>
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
                  onClick={() => remove(q.id)}
                  className="text-tertiary hover:text-hanko"
                  aria-label="Remove"
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      {/* ---- Chooser ---- */}
      {chooserOpen && (
        <Modal onClose={() => setChooserOpen(false)} title="Add a question">
          <div className="grid gap-3 p-5 sm:grid-cols-3">
            <button
              onClick={() => {
                setChooserOpen(false);
                setPickerOpen(true);
              }}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <Library size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                Pick from bank
              </span>
              <span className="text-sm text-secondary">
                Choose an existing {meta.label} question.
              </span>
            </button>
            <button
              onClick={() => {
                setChooserOpen(false);
                setDraft(freshDraft());
                setNewOpen(true);
              }}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <PencilLine size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                New question
              </span>
              <span className="text-sm text-secondary">Write one now.</span>
            </button>
            <button
              onClick={() => {
                setChooserOpen(false);
                setImportOpen(true);
              }}
              className="group flex flex-col items-start gap-2 rounded-lg border border-line-strong p-4 text-left transition-colors hover:border-indigo hover:bg-washi-deep/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong text-indigo group-hover:border-indigo">
                <FileUp size={17} />
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
                Import .docx
              </span>
              <span className="text-sm text-secondary">
                Bulk-add from a Word document.
              </span>
            </button>
          </div>
        </Modal>
      )}

      {/* ---- Pick from bank ---- */}
      {pickerOpen && (
        <Modal
          onClose={() => setPickerOpen(false)}
          title={`Add a ${meta.label} question`}
          bodyClass="overflow-y-auto"
        >
          <ul className="divide-y divide-line">
            {bank.map((q) => {
              const already = chosen.includes(q.id);
              return (
                <li key={q.id}>
                  <button
                    disabled={already}
                    onClick={() => {
                      addFromBank(q.id);
                      setPickerOpen(false);
                    }}
                    className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-washi-deep/40 disabled:opacity-45"
                  >
                    {already ? (
                      <Check size={16} className="mt-0.5 text-matcha-deep" />
                    ) : (
                      <Circle size={16} className="mt-0.5 text-tertiary" />
                    )}
                    <span className="flex-1 text-sm text-sumi">{q.promptText}</span>
                  </button>
                </li>
              );
            })}
            {bank.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-tertiary">
                No {meta.label} questions in your bank yet — use “New question” or
                import a .docx.
              </li>
            )}
          </ul>
        </Modal>
      )}

      {/* ---- Import .docx ---- */}
      {importOpen && (
        <Modal
          onClose={() => setImportOpen(false)}
          title={`Import ${meta.label} questions`}
          bodyClass="overflow-y-auto"
        >
          <DocxImport onImport={importQuestions} />
        </Modal>
      )}

      {/* ---- New question ---- */}
      {newOpen && (
        <Modal
          onClose={() => setNewOpen(false)}
          title="New question"
          bodyClass="overflow-y-auto"
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setNewOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={saveNew}
                disabled={!draftValid}
              >
                <Check size={15} /> Save &amp; add
              </button>
            </>
          }
        >
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-line bg-washi-deep/50 px-3 py-2">
                <CategoryBadge category={cat} size="sm" />
                <span className="text-sm font-medium text-sumi">{meta.label}</span>
              </div>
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

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-tertiary">
                Audio script (optional) — read aloud in the test
              </span>
              <textarea
                className="field min-h-16 leading-relaxed"
                value={draft.promptAudioScript}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, promptAudioScript: e.target.value }))
                }
                placeholder="読み上げるテキスト…"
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
