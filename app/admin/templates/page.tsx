import Link from "next/link";
import { Plus, Clock, ListChecks, Target } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel } from "@/components/Ledger";
import { LevelBadge } from "@/components/Badges";
import { SECTION_KANJI } from "@/lib/mock";
import { getTemplates } from "@/lib/data";

export default async function TemplatesPage() {
  const TEMPLATES = await getTemplates();
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="Exam templates"
        lede="The fixed skeleton for each level — sections, timing, and thresholds. Teachers fill the slots; they never touch the structure."
      >
        <Link href="/admin/templates/new" className="btn btn-primary">
          <Plus size={16} /> New template
        </Link>
      </PageHead>

      <div className="mt-6 space-y-5">
        {TEMPLATES.map((tpl) => {
          const totalMin = tpl.sections.reduce((n, s) => n + s.timeLimitMinutes, 0);
          const totalQ = tpl.sections.reduce((n, s) => n + s.questionCount, 0);
          return (
            <Panel key={tpl.id}>
              <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <LevelBadge level={tpl.level} size="lg" />
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-sumi">
                      {tpl.name}
                    </h2>
                    <p className="text-xs text-tertiary">
                      Created by {tpl.createdBy}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-[family-name:var(--font-mono)] text-sm text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks size={14} className="text-indigo-haze" />
                    {tpl.sections.length} sections
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Target size={14} className="text-indigo-haze" />
                    {totalQ} questions
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} className="text-indigo-haze" />
                    {totalMin} min
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
                {tpl.sections.map((s) => (
                  <div key={s.id} className="bg-washi px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="genko-cell h-7 w-7" aria-hidden>
                        <span className="font-[family-name:var(--font-display)] text-xs font-bold text-indigo">
                          {SECTION_KANJI[s.questionType]}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-sumi">
                        {s.name}
                      </span>
                    </div>
                    <dl className="mt-3 space-y-1 font-[family-name:var(--font-mono)] text-xs text-secondary">
                      <div className="flex justify-between">
                        <dt className="text-tertiary">Time</dt>
                        <dd>{s.timeLimitMinutes} min</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-tertiary">Items</dt>
                        <dd>{s.questionCount}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-tertiary">Pass ≥</dt>
                        <dd className="text-indigo">
                          {s.passThreshold}/{s.maxPoints}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
