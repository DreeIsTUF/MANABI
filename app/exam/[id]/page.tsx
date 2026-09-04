import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Maximize,
  Eye,
  Clock,
  Volume2,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { ExamBadge } from "@/components/Badges";
import { SECTION_KANJI, LEVEL_META } from "@/lib/mock";
import { CATEGORY_META } from "@/lib/categories";
import { examById, getTemplateById } from "@/lib/data";

export default async function ExamStart({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exam = await examById(id);
  const tpl = exam ? await getTemplateById(exam.templateId) : null;
  if (!exam || !tpl) notFound();

  const totalMin = tpl.sections.reduce((n, s) => n + s.timeLimitMinutes, 0);
  // Actual questions slotted into this exam (not the template's slot capacity).
  const totalQ = exam.sections.reduce((n, s) => n + s.questionIds.length, 0);
  const isFlat = exam.category !== "JLPT";
  const catMeta = CATEGORY_META[exam.category];

  return (
    <main className="paper-grid min-h-dvh">
      <div className="mx-auto max-w-3xl px-6 py-8">
        <Link
          href="/student"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
        >
          <ArrowLeft size={15} /> Available exams
        </Link>

        <div className="mt-6 ledger overflow-hidden bg-washi rise">
          {/* header */}
          <div className="flex items-center gap-4 border-b border-line bg-indigo px-6 py-6">
            <span className="rounded-xl bg-white/15 p-0.5">
              <ExamBadge category={exam.category} level={exam.level} size="lg" />
            </span>
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-washi">
                {exam.title}
              </h1>
              <p className="mt-0.5 text-sm text-washi/70">
                {isFlat ? `${catMeta.label} practice` : LEVEL_META[exam.level].blurb}{" "}
                · {totalQ} questions · {totalMin} minutes
              </p>
            </div>
          </div>

          {/* sections outline — JLPT only */}
          {!isFlat && (
          <div className="border-b border-line px-6 py-5">
            <h2 className="mb-3 font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-wide text-tertiary">
              Order of sections
            </h2>
            <ol className="space-y-px overflow-hidden rounded-lg border border-line">
              {tpl.sections.map((s, i) => (
                <li
                  key={s.id}
                  className="flex items-center gap-3 border-b border-line bg-washi px-4 py-3 last:border-b-0"
                >
                  <span className="font-[family-name:var(--font-mono)] text-sm text-tertiary">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="genko-cell h-8 w-8" aria-hidden>
                    <span className="font-[family-name:var(--font-display)] text-sm font-bold text-indigo">
                      {SECTION_KANJI[s.questionType]}
                    </span>
                  </span>
                  <span className="flex-1 text-sm font-medium text-sumi">
                    {s.name}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-secondary">
                    {s.questionCount} items
                  </span>
                  <span className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] text-xs text-secondary">
                    <Clock size={12} /> {s.timeLimitMinutes}′
                  </span>
                </li>
              ))}
            </ol>
          </div>
          )}

          {/* rules + proctoring disclosure (spec §5) */}
          <div className="px-6 py-5">
            <h2 className="mb-3 font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-wide text-tertiary">
              Before you begin
            </h2>
            <ul className="space-y-3 text-sm">
              <Rule icon={Clock}>
                {isFlat ? (
                  <>
                    This test is <strong className="text-sumi">one timed
                    list</strong> of {totalQ} questions. When the{" "}
                    {totalMin}-minute clock runs out it submits automatically.
                  </>
                ) : (
                  <>
                    Each section is <strong className="text-sumi">timed
                    separately</strong>. When a section&rsquo;s clock runs out it
                    submits and the next begins — you cannot return to it.
                  </>
                )}
              </Rule>
              <Rule icon={Maximize}>
                The exam runs in <strong className="text-sumi">fullscreen</strong>.
                We&rsquo;ll request it when you begin.
              </Rule>
              <Rule icon={Eye}>
                <strong className="text-sumi">Proctoring is on.</strong>{" "}
                Switching tabs, or leaving fullscreen a second time, will{" "}
                <strong className="text-sumi">automatically submit your exam</strong>.
                Every event is recorded and shown to your teacher.
              </Rule>
              <Rule icon={Volume2}>
                Listening questions are read aloud by your browser. A{" "}
                <strong className="text-sumi">text transcript</strong> is always
                available if you can&rsquo;t use audio.
              </Rule>
            </ul>

            <div className="mt-5 flex items-start gap-3 rounded-lg border border-line bg-washi-deep/50 px-4 py-3">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-indigo-haze" />
              <p className="text-sm leading-relaxed text-secondary">
                By starting, you acknowledge that tab-switch and fullscreen-exit
                counts are recorded on your attempt and visible to your teacher
                and the institute.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-tertiary">
                Good luck — がんばって。
              </span>
              <Link href={`/exam/${exam.id}/take`} className="btn btn-primary">
                Enter fullscreen &amp; begin <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Rule({
  icon: Icon,
  children,
}: {
  icon: typeof Clock;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line-strong text-indigo">
        <Icon size={14} />
      </span>
      <span className="leading-relaxed text-secondary">{children}</span>
    </li>
  );
}
