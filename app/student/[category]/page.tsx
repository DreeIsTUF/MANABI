import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Clock,
  ArrowRight,
  ArrowLeft,
  ListChecks,
  CalendarClock,
} from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { ExamBadge } from "@/components/Badges";
import { LEVEL_META, SECTION_KANJI } from "@/lib/mock";
import { categoryFromSlug, CATEGORY_META } from "@/lib/categories";
import { getPublishedExamsByCategory, getTemplates } from "@/lib/data";

export default async function CategoryExams({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = categoryFromSlug(slug);
  if (!category) notFound();
  const meta = CATEGORY_META[category];

  const [open, templates] = await Promise.all([
    getPublishedExamsByCategory(category),
    getTemplates(),
  ]);
  const templateById = (id: string) => templates.find((t) => t.id === id);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <Link
        href="/student"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
      >
        <ArrowLeft size={15} /> All categories
      </Link>
      <PageHead
        title={`${meta.label} exams`}
        lede={
          meta.flat
            ? "Single timed lists — one overall pass mark, no sections to advance through."
            : "Assigned mock exams you can sit now. Each runs one section at a time under a per-section timer."
        }
      />

      {open.length === 0 ? (
        <div className="mt-8 ledger px-6 py-16 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
            No {meta.label} tests yet
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Nothing has been published in this category. Check back soon.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {open.map((exam) => {
            const tpl = templateById(exam.templateId);
            const totalMin =
              tpl?.sections.reduce((n, s) => n + s.timeLimitMinutes, 0) ?? 0;
            // Actual questions slotted (not the template's slot capacity).
            const totalQ = exam.sections.reduce(
              (n, s) => n + s.questionIds.length,
              0
            );
            return (
              <article
                key={exam.id}
                className="ledger overflow-hidden transition-transform hover:-translate-y-0.5"
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <ExamBadge
                      category={exam.category}
                      level={exam.level}
                      size="lg"
                    />
                    <div>
                      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-sumi">
                        {exam.title}
                      </h2>
                      <p className="mt-0.5 text-sm text-secondary">
                        {exam.category === "JLPT"
                          ? `${LEVEL_META[exam.level].blurb} · ${exam.assignedClass}`
                          : `${meta.label} practice${exam.assignedClass ? ` · ${exam.assignedClass}` : ""}`}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-[family-name:var(--font-mono)] text-xs text-tertiary">
                        <span className="inline-flex items-center gap-1.5">
                          <ListChecks size={13} /> {totalQ} questions
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} /> {totalMin} min
                        </span>
                        {exam.window && (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock size={13} /> {exam.window}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/exam/${exam.id}`}
                    className="btn btn-primary self-start sm:self-center"
                  >
                    Start <ArrowRight size={16} />
                  </Link>
                </div>

                {/* section rail — JLPT only (flat tests are a single list) */}
                {exam.category === "JLPT" && (
                  <div className="flex flex-wrap gap-px border-t border-line bg-line">
                    {tpl?.sections.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-1 items-center gap-2 bg-washi px-4 py-2.5"
                      >
                        <span className="genko-cell h-6 w-6" aria-hidden>
                          <span className="font-[family-name:var(--font-display)] text-[0.65rem] font-bold text-indigo">
                            {SECTION_KANJI[s.questionType]}
                          </span>
                        </span>
                        <span className="text-xs font-medium text-secondary">
                          {s.name}
                        </span>
                        <span className="ml-auto font-[family-name:var(--font-mono)] text-xs text-tertiary">
                          {s.timeLimitMinutes}′
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
