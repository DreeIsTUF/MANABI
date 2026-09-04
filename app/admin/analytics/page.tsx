import { PageHead } from "@/components/AppShell";
import { FigureStrip, Panel, Th, Td } from "@/components/Ledger";
import { LevelBadge } from "@/components/Badges";
import { getAttempts, getExams } from "@/lib/data";
import { LEVELS } from "@/lib/mock";
import type { Level } from "@/lib/types";

function pct(passed: number, total: number) {
  return total ? Math.round((passed / total) * 100) : 0;
}

/** Horizontal pass-rate bar row. */
function RateRow({
  label,
  badge,
  passed,
  total,
}: {
  label: string;
  badge?: React.ReactNode;
  passed: number;
  total: number;
}) {
  const p = pct(passed, total);
  const tone = p >= 60 ? "bg-matcha" : p >= 40 ? "bg-kinari" : "bg-hanko";
  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <div className="flex w-36 shrink-0 items-center gap-2 text-sm text-sumi">
        {badge}
        {label}
      </div>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-washi-deep">
        <div
          className={`h-full rounded-full ${total ? tone : ""}`}
          style={{ width: `${p}%` }}
        />
      </div>
      <div className="w-24 shrink-0 text-right font-[family-name:var(--font-mono)] text-sm tabular-nums text-sumi">
        {total ? `${p}%` : "—"}{" "}
        <span className="text-tertiary">({passed}/{total})</span>
      </div>
    </div>
  );
}

export default async function AdminAnalytics() {
  const [attempts, exams] = await Promise.all([getAttempts(), getExams()]);
  const examById = (id: string) => exams.find((e) => e.id === id);

  // ---- Pass rate by level ----
  const levelAgg = new Map<Level, { total: number; passed: number }>();
  for (const l of LEVELS) levelAgg.set(l, { total: 0, passed: 0 });
  for (const a of attempts) {
    const lvl = examById(a.examId)?.level;
    if (!lvl) continue;
    const e = levelAgg.get(lvl)!;
    e.total++;
    if (a.overallPass) e.passed++;
  }

  // ---- Pass rate by section (which sections trip students up) ----
  const sectionAgg = new Map<string, { total: number; passed: number }>();
  for (const a of attempts) {
    for (const s of a.sectionResults) {
      const e = sectionAgg.get(s.name) ?? { total: 0, passed: 0 };
      e.total++;
      if (s.passed) e.passed++;
      sectionAgg.set(s.name, e);
    }
  }
  const sections = [...sectionAgg.entries()].sort(
    (a, b) => pct(a[1].passed, a[1].total) - pct(b[1].passed, b[1].total)
  );

  // ---- Attempts over time (by submission date) ----
  const dayAgg = new Map<string, { total: number; passed: number }>();
  for (const a of attempts) {
    const day = (a.submittedAt ?? "").slice(0, 10);
    if (!day) continue;
    const e = dayAgg.get(day) ?? { total: 0, passed: 0 };
    e.total++;
    if (a.overallPass) e.passed++;
    dayAgg.set(day, e);
  }
  const days = [...dayAgg.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-14);
  const dayMax = Math.max(1, ...days.map(([, v]) => v.total));

  // ---- Flagged attempts (proctoring concern) ----
  const flagged = attempts.filter((a) => a.status === "flagged");

  // ---- Teacher activity ----
  const teacherAgg = new Map<
    string,
    { exams: number; attempts: number; passed: number }
  >();
  for (const e of exams) {
    const t = teacherAgg.get(e.publishedBy) ?? { exams: 0, attempts: 0, passed: 0 };
    t.exams++;
    teacherAgg.set(e.publishedBy, t);
  }
  for (const a of attempts) {
    const e = examById(a.examId);
    if (!e) continue;
    const t = teacherAgg.get(e.publishedBy);
    if (!t) continue;
    t.attempts++;
    if (a.overallPass) t.passed++;
  }
  const teachers = [...teacherAgg.entries()].sort(
    (a, b) => b[1].attempts - a[1].attempts
  );

  const overallPass = pct(
    attempts.filter((a) => a.overallPass).length,
    attempts.length
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <PageHead
        title="Analytics"
        lede="Pass rates by level and section, activity over time, proctoring flags, and teacher output across the institute."
      />

      <div className="mt-6">
        <FigureStrip
          items={[
            { value: String(attempts.length), label: "Submitted attempts" },
            { value: `${overallPass}%`, label: "Overall pass rate", tone: "matcha" },
            { value: String(flagged.length), label: "Flagged attempts", tone: "hanko" },
            {
              value: String(exams.filter((e) => e.status === "published").length),
              label: "Live exams",
            },
          ]}
        />
      </div>

      {attempts.length === 0 ? (
        <Panel className="mt-6">
          <p className="px-5 py-10 text-center text-sm text-tertiary">
            No submitted attempts yet — analytics will populate as students sit
            exams.
          </p>
        </Panel>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Pass rate by level">
              <div className="divide-y divide-line">
                {LEVELS.map((l) => {
                  const e = levelAgg.get(l)!;
                  return (
                    <RateRow
                      key={l}
                      label=""
                      badge={<LevelBadge level={l} size="sm" />}
                      passed={e.passed}
                      total={e.total}
                    />
                  );
                })}
              </div>
            </Panel>

            <Panel title="Pass rate by section">
              <div className="divide-y divide-line">
                {sections.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-tertiary">
                    No section data yet.
                  </p>
                ) : (
                  sections.map(([name, e]) => (
                    <RateRow
                      key={name}
                      label={name}
                      passed={e.passed}
                      total={e.total}
                    />
                  ))
                )}
              </div>
            </Panel>
          </div>

          <Panel title="Attempts over time" className="mt-6">
            <div className="px-5 py-5">
              <div className="flex h-36 items-end gap-2">
                {days.map(([day, v]) => (
                  <div
                    key={day}
                    className="flex flex-1 flex-col items-center gap-1.5"
                    title={`${day}: ${v.total} attempts, ${pct(v.passed, v.total)}% passed`}
                  >
                    <span className="font-[family-name:var(--font-mono)] text-[0.6rem] text-tertiary">
                      {v.total}
                    </span>
                    <div className="flex w-full items-end justify-center">
                      <div
                        className="w-full max-w-[2.5rem] rounded-t bg-indigo"
                        style={{ height: `${(v.total / dayMax) * 96}px` }}
                      />
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-[0.6rem] text-tertiary">
                      {day.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-tertiary">
                Attempts submitted per day (last {days.length} active day
                {days.length === 1 ? "" : "s"}). Hover a bar for its pass rate.
              </p>
            </div>
          </Panel>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
            <Panel title="Teacher activity">
              <table className="w-full">
                <thead className="border-b border-line bg-washi-deep/40">
                  <tr>
                    <Th>Teacher</Th>
                    <Th className="text-center">Exams</Th>
                    <Th className="text-center">Attempts</Th>
                    <Th className="text-right">Pass rate</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {teachers.map(([name, t]) => (
                    <tr key={name} className="hover:bg-washi-deep/30">
                      <Td className="font-medium text-sumi">{name}</Td>
                      <Td className="text-center font-[family-name:var(--font-mono)] tabular-nums">
                        {t.exams}
                      </Td>
                      <Td className="text-center font-[family-name:var(--font-mono)] tabular-nums">
                        {t.attempts}
                      </Td>
                      <Td className="text-right font-[family-name:var(--font-mono)] tabular-nums">
                        {t.attempts ? `${pct(t.passed, t.attempts)}%` : "—"}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>

            <Panel
              title="Flagged attempts"
              action={
                <span className="font-[family-name:var(--font-mono)] text-xs text-hanko-deep">
                  {flagged.length} flagged
                </span>
              }
            >
              {flagged.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-tertiary">
                  No proctoring flags — all clean.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {flagged.map((a) => {
                    const exam = examById(a.examId);
                    return (
                      <li
                        key={a.id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-sumi">
                            {a.studentName}
                          </div>
                          <div className="truncate text-xs text-tertiary">
                            {exam?.title} · {a.submittedAt}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[color-mix(in_srgb,var(--color-hanko)_10%,transparent)] px-2.5 py-1 text-xs font-medium text-hanko-deep">
                          ⚑ {a.tabSwitchCount} tab · {a.fullscreenExitCount} exit
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
