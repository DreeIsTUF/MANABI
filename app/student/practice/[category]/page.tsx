import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ArrowLeft, ListChecks, Dumbbell } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { ExamBadge } from "@/components/Badges";
import { LEVEL_META } from "@/lib/mock";
import { categoryFromSlug, CATEGORY_META } from "@/lib/categories";
import { getPublishedExamsByCategory, getTemplates } from "@/lib/data";

export default async function PracticeCategoryExams({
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
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/student/practice"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-indigo"
      >
        <ArrowLeft size={15} /> All practice categories
      </Link>
      <PageHead
        title={`${meta.label} — practice`}
        lede="Unproctored and untimed. Answer freely, submit, and see how you'd score. Nothing here is recorded."
      />

      {open.length === 0 ? (
        <div className="mt-8 ledger px-6 py-12 text-center sm:py-16">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
            No {meta.label} tests to practice yet
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Once a teacher publishes one, it&rsquo;ll show up here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {open.map((exam) => {
            const tpl = templateById(exam.templateId);
            const totalMin =
              tpl?.sections.reduce((n, s) => n + s.timeLimitMinutes, 0) ?? 0;
            const totalQ = exam.sections.reduce(
              (n, s) => n + s.questionIds.length,
              0
            );
            return (
              <article
                key={exam.id}
                className="ledger flex flex-col gap-4 p-4 transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <ExamBadge category={exam.category} level={exam.level} size="lg" />
                  <div className="min-w-0">
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi sm:text-xl">
                      {exam.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-secondary">
                      {exam.category === "JLPT"
                        ? LEVEL_META[exam.level].blurb
                        : `${meta.label} practice`}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-[family-name:var(--font-mono)] text-xs text-tertiary">
                      <span className="inline-flex items-center gap-1.5">
                        <ListChecks size={13} /> {totalQ} questions
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={13} /> ~{totalMin} min
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href={`/exam/${exam.id}/practice`}
                  className="btn btn-primary w-full sm:w-auto sm:self-center"
                >
                  <Dumbbell size={16} /> Practice
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
