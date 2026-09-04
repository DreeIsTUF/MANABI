"use client";

import { useRef, useState } from "react";
import {
  FileUp,
  Loader2,
  AlertTriangle,
  Check,
  CircleCheck,
  Download,
  X,
} from "lucide-react";
import { parseQuestionsDocx } from "@/lib/actions";
import type { ParsedQuestion } from "@/lib/docxParse";

/**
 * .docx bulk-import panel. Extracts + parses server-side, previews the drafts,
 * and hands the confirmed questions back to the parent via onImport.
 */
export function DocxImport({
  onImport,
  templateHref = "/templates/question-import-template.docx",
  hint,
}: {
  onImport: (questions: ParsedQuestion[]) => void;
  templateHref?: string;
  hint?: React.ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    questions: ParsedQuestion[];
    errors: string[];
  } | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    setFileName(file.name);
    setParsing(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await parseQuestionsDocx(fd);
    setParsing(false);
    if (res.ok && res.data) setResult(res.data);
    else setError(res.ok ? "No questions found." : res.error);
  }

  function reset() {
    setFileName(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-4 p-5">
      <a
        href={templateHref}
        download
        className="flex items-center gap-3 rounded-lg border border-indigo/30 bg-indigo-wash px-4 py-3 text-sm transition-colors hover:border-indigo"
      >
        <Download size={18} className="shrink-0 text-indigo" />
        <span className="flex-1">
          <span className="block font-semibold text-indigo">
            Download the .docx template
          </span>
          <span className="text-xs text-secondary">
            Fill in your questions following its format, then upload it below.
          </span>
        </span>
      </a>

      <input
        ref={inputRef}
        type="file"
        accept=".docx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {!result && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={parsing}
          className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-line-strong px-6 py-10 text-center transition-colors hover:border-indigo hover:bg-washi-deep/40 disabled:opacity-60"
        >
          {parsing ? (
            <Loader2 size={26} className="animate-spin text-indigo" />
          ) : (
            <FileUp size={26} className="text-indigo" />
          )}
          <span className="font-[family-name:var(--font-display)] font-bold text-sumi">
            {parsing ? "Reading document…" : fileName ?? "Choose a .docx file"}
          </span>
          <span className="max-w-sm text-xs leading-relaxed text-secondary">
            {hint ?? (
              <>
                One blank line between questions. Mark the answer with a leading{" "}
                <code className="rounded bg-washi-deep px-1">*</code> or an{" "}
                <code className="rounded bg-washi-deep px-1">ANSWER: B</code> line.
                Optional:{" "}
                <code className="rounded bg-washi-deep px-1">POINTS:</code>,{" "}
                <code className="rounded bg-washi-deep px-1">AUDIO:</code>,{" "}
                <code className="rounded bg-washi-deep px-1">PASSAGE:</code>.
              </>
            )}
          </span>
        </button>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-hanko/40 bg-[color-mix(in_srgb,var(--color-hanko)_10%,#fff)] px-4 py-3 text-sm text-hanko-deep"
        >
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-matcha-deep">
              <CircleCheck size={16} /> {result.questions.length} question
              {result.questions.length === 1 ? "" : "s"} parsed
            </span>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-xs font-medium text-tertiary hover:text-sumi"
            >
              <X size={13} /> Choose another
            </button>
          </div>

          {result.errors.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-kinari/40 bg-[color-mix(in_srgb,var(--color-kinari)_10%,#fff)] px-4 py-3 text-xs text-sumi-soft">
              {result.errors.map((er, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle size={13} className="mt-px shrink-0 text-kinari" />
                  {er}
                </li>
              ))}
            </ul>
          )}

          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {result.questions.map((q, i) => (
              <li key={i} className="px-4 py-3">
                <div className="line-clamp-2 text-sm font-medium text-sumi">
                  {i + 1}. {q.promptText}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {q.options.map((o, oi) => (
                    <span
                      key={oi}
                      className={`rounded px-2 py-0.5 text-xs ${
                        oi === q.correctOptionIndex
                          ? "bg-[color-mix(in_srgb,var(--color-matcha)_16%,#fff)] font-semibold text-matcha-deep"
                          : "bg-washi-deep text-secondary"
                      }`}
                    >
                      {oi === q.correctOptionIndex && (
                        <Check size={10} className="mr-0.5 inline" />
                      )}
                      {o}
                    </span>
                  ))}
                </div>
                {q.warnings.length > 0 && (
                  <div className="mt-1 text-[0.7rem] text-kinari">
                    {q.warnings.join(" ")}
                  </div>
                )}
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => {
              onImport(result.questions);
              reset();
            }}
            disabled={result.questions.length === 0}
            className="btn btn-primary w-full disabled:opacity-50"
          >
            <FileUp size={15} /> Import {result.questions.length} question
            {result.questions.length === 1 ? "" : "s"}
          </button>
        </div>
      )}
    </div>
  );
}
