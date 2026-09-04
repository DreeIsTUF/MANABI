import Link from "next/link";
import { Plus, ArrowUpRight, Library, Layers } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { FigureStrip, Panel, Th, Td } from "@/components/Ledger";
import { ExamBadge, StatusPill } from "@/components/Badges";
import { SECTION_KANJI } from "@/lib/mock";
import { requireUser } from "@/lib/authz";
import {
  getExamsByPublisher,
  getQuestionsByCreator,
  getAttemptsForPublisher,
} from "@/lib/data";

export default async function TeacherOverview() {
  const user = await requireUser();
  const me = user.name ?? "there";
  const [myExams, myQuestions, myAttempts] = await Promise.all([
    getExamsByPublisher(user.id),
    getQuestionsByCreator(user.id),
    getAttemptsForPublisher(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title={`Good morning, ${me.split(" ")[0]}`}
        lede="Write questions, slot them into a template, and publish directly — no approval queue."
      >
        <Link href="/teacher/questions" className="btn btn-ghost">
          <Plus size={16} /> New question
        </Link>
        <Link href="/teacher/build" className="btn btn-primary">
          <Layers size={16} /> Build exam
        </Link>
      </PageHead>

      <div className="mt-6">
        <FigureStrip
          items={[
            { value: String(myQuestions.length), label: "My questions" },
            { value: String(myExams.filter((e) => e.status === "published").length), label: "Published exams", tone: "matcha" },
            { value: String(myExams.filter((e) => e.status === "draft").length), label: "Drafts" },
            { value: String(myAttempts.length), label: "Attempts sat" },
          ]}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel
          title="My exams"
          action={
            <Link
              href="/teacher/results"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo"
            >
              Results <ArrowUpRight size={14} />
            </Link>
          }
        >
          <table className="w-full">
            <thead className="border-b border-line bg-washi-deep/40">
              <tr>
                <Th>Exam</Th>
                <Th>Class</Th>
                <Th className="text-center">Status</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {myExams.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-10 text-center text-sm text-tertiary"
                  >
                    No exams yet —{" "}
                    <Link href="/teacher/build" className="font-semibold text-indigo">
                      build your first
                    </Link>
                    .
                  </td>
                </tr>
              )}
              {myExams.map((e) => (
                <tr key={e.id} className="hover:bg-washi-deep/30">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <ExamBadge category={e.category} level={e.level} size="sm" />
                      <span className="font-medium text-sumi">{e.title}</span>
                    </div>
                  </Td>
                  <Td className="text-secondary">{e.assignedClass}</Td>
                  <Td className="text-center">
                    <StatusPill status={e.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title="Question bank by section">
          <ul className="divide-y divide-line">
            {(["vocab", "grammar", "reading", "listening"] as const).map((t) => {
              const count = myQuestions.filter((q) => q.sectionType === t).length;
              const label = {
                vocab: "Vocabulary",
                grammar: "Grammar",
                reading: "Reading",
                listening: "Listening",
              }[t];
              return (
                <li key={t} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="genko-cell h-8 w-8" aria-hidden>
                    <span className="font-[family-name:var(--font-display)] text-sm font-bold text-indigo">
                      {SECTION_KANJI[t]}
                    </span>
                  </span>
                  <span className="flex-1 text-sm font-medium text-sumi">
                    {label}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-sm tabular-nums text-secondary">
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line px-5 py-3">
            <Link
              href="/teacher/questions"
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo"
            >
              <Library size={15} /> Open question bank
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
