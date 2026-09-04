import Link from "next/link";
import { ArrowUpRight, Plus, Info } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { FigureStrip, Panel, Th, Td } from "@/components/Ledger";
import { LevelBadge, StatusPill } from "@/components/Badges";
import { LEVELS, LEVEL_META } from "@/lib/mock";
import { getUsers, getExams, getAttempts, getTemplates } from "@/lib/data";

export default async function AdminOverview() {
  const [people, EXAMS, ATTEMPTS, TEMPLATES] = await Promise.all([
    getUsers(),
    getExams(),
    getAttempts(),
    getTemplates(),
  ]);
  const teachers = people.filter((p) => p.role === "teacher");
  const students = people.filter((p) => p.role === "student");
  const published = EXAMS.filter((e) => e.status === "published");
  const passRate = ATTEMPTS.length
    ? Math.round(
        (ATTEMPTS.filter((a) => a.overallPass).length / ATTEMPTS.length) * 100
      )
    : 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="Institute overview"
        lede="Every level template, every teacher, and every attempt across the school, in one place."
      >
        <Link href="/admin/templates/new" className="btn btn-primary">
          <Plus size={16} /> New template
        </Link>
      </PageHead>

      <div className="mt-6 rise">
        <FigureStrip
          items={[
            { value: String(teachers.length), label: "Teachers" },
            { value: String(students.length), label: "Students" },
            { value: String(published.length), label: "Live exams" },
            { value: `${passRate}%`, label: "Overall pass rate", tone: "matcha" },
          ]}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Recent attempts across institute */}
        <Panel
          title="Latest attempts"
          action={
            <Link
              href="/admin/results"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo"
            >
              All results <ArrowUpRight size={14} />
            </Link>
          }
        >
          <table className="w-full">
            <thead className="border-b border-line bg-washi-deep/40">
              <tr>
                <Th>Student</Th>
                <Th>Exam</Th>
                <Th className="text-right">Score</Th>
                <Th className="text-center">Verdict</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ATTEMPTS.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-sm text-tertiary"
                  >
                    No attempts yet — results will appear as students sit exams.
                  </td>
                </tr>
              )}
              {ATTEMPTS.map((a) => {
                const exam = EXAMS.find((e) => e.id === a.examId);
                return (
                  <tr key={a.id} className="hover:bg-washi-deep/30">
                    <Td>
                      <div className="font-medium text-sumi">{a.studentName}</div>
                      <div className="text-xs text-tertiary">{a.submittedAt}</div>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        {exam && <LevelBadge level={exam.level} size="sm" />}
                        <span className="truncate text-sm text-secondary">
                          {exam?.title}
                        </span>
                      </div>
                    </Td>
                    <Td className="text-right font-[family-name:var(--font-mono)] tabular-nums">
                      {a.overallScore}
                      <span className="text-tertiary">/{a.overallMax}</span>
                    </Td>
                    <Td className="text-center">
                      <span
                        className={
                          a.overallPass
                            ? "font-semibold text-matcha-deep"
                            : "font-semibold text-hanko-deep"
                        }
                      >
                        {a.overallPass ? "合 Pass" : "否 Fail"}
                      </span>
                      {a.status === "flagged" && (
                        <div className="mt-0.5 text-xs text-hanko">⚑ flagged</div>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        {/* Level template coverage */}
        <Panel title="Level coverage">
          <ul className="divide-y divide-line">
            {LEVELS.map((lvl) => {
              const tpl = TEMPLATES.find((t) => t.level === lvl);
              return (
                <li
                  key={lvl}
                  className="flex items-center gap-3 px-5 py-3.5"
                >
                  <LevelBadge level={lvl} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-sumi">
                      {LEVEL_META[lvl].blurb}
                    </div>
                    <div className="text-xs text-tertiary">
                      {tpl
                        ? `${tpl.sections.length} sections · ${tpl.sections.reduce((n, s) => n + s.questionCount, 0)} questions`
                        : "No template yet"}
                    </div>
                  </div>
                  {tpl ? (
                    <StatusPill status="published" />
                  ) : (
                    <Link
                      href="/admin/templates/new"
                      className="text-xs font-semibold text-indigo"
                    >
                      Create
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      {/* Scoring note — JLPT sectional rule made visible */}
      <div className="mt-6 ledger flex items-start gap-4 bg-indigo-wash px-5 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-indigo ring-1 ring-inset ring-[color-mix(in_srgb,var(--color-indigo)_20%,#fff)]">
          <Info size={18} />
        </span>
        <div className="text-sm text-secondary">
          <span className="font-semibold text-sumi">Sectional pass rule.</span>{" "}
          A student can score high overall and still fail if any single section
          falls below its threshold — the portal enforces this on every attempt,
          exactly as the real JLPT does.
        </div>
      </div>
    </div>
  );
}
