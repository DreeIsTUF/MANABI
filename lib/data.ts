/**
 * Server-only data-access layer.
 *
 * Every function returns the SAME shape the components already consume from
 * lib/mock.ts, so Phase 3 can swap component imports from the mock module to
 * this one without touching component logic. (Phase 1 stands this up; it does
 * not yet rewire the client components — that is Phase 3's API layer.)
 */
import { prisma } from "./prisma";
import { isFlagged } from "./examRules";
import type {
  Attempt,
  Category,
  Exam,
  Level,
  Person,
  Question,
  QuestionType,
  Role,
  Section,
  SectionResult,
  Template,
} from "./types";

function fmtDateTime(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
}
function fmtDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const toOptions = (v: unknown) =>
  (v as string[]).slice(0, 4) as [string, string, string, string];

// ---- Users ----
export async function getUsers(): Promise<Person[]> {
  const rows = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as Role,
    active: u.active,
  }));
}

// ---- Templates ----
export async function getTemplates(): Promise<Template[]> {
  const rows = await prisma.template.findMany({
    include: { createdBy: true, sections: { orderBy: { order: "asc" } } },
  });
  return rows.map(mapTemplate);
}
export async function getTemplateById(id: string): Promise<Template | null> {
  const t = await prisma.template.findUnique({
    where: { id },
    include: { createdBy: true, sections: { orderBy: { order: "asc" } } },
  });
  return t ? mapTemplate(t) : null;
}
function mapTemplate(t: {
  id: string;
  level: string;
  category: string;
  name: string;
  createdBy: { name: string };
  sections: {
    id: string;
    name: string;
    order: number;
    timeLimitMinutes: number;
    questionCount: number;
    passThreshold: number;
    maxPoints: number;
    questionType: string;
  }[];
}): Template {
  return {
    id: t.id,
    level: t.level as Level,
    category: t.category as Category,
    name: t.name,
    createdBy: t.createdBy.name,
    sections: t.sections.map(
      (s): Section => ({
        id: s.id,
        name: s.name,
        order: s.order,
        timeLimitMinutes: s.timeLimitMinutes,
        questionCount: s.questionCount,
        passThreshold: s.passThreshold,
        maxPoints: s.maxPoints,
        questionType: s.questionType as QuestionType,
      })
    ),
  };
}

// ---- Questions ----
export async function getQuestions(): Promise<Question[]> {
  const rows = await prisma.question.findMany({ include: { createdBy: true } });
  return rows.map((q) => ({
    id: q.id,
    level: q.level as Level,
    category: q.category as Category,
    sectionType: q.sectionType as QuestionType,
    createdBy: q.createdBy.name,
    promptText: q.promptText,
    promptAudioScript: q.promptAudioScript ?? undefined,
    passage: q.passage ?? undefined,
    options: toOptions(q.options),
    correctOptionIndex: q.correctOptionIndex,
    playLimit: q.playLimit ?? undefined,
    points: q.points,
  }));
}
export async function questionById(id: string): Promise<Question | null> {
  const q = await prisma.question.findUnique({
    where: { id },
    include: { createdBy: true },
  });
  if (!q) return null;
  return {
    id: q.id,
    level: q.level as Level,
    category: q.category as Category,
    sectionType: q.sectionType as QuestionType,
    createdBy: q.createdBy.name,
    promptText: q.promptText,
    promptAudioScript: q.promptAudioScript ?? undefined,
    passage: q.passage ?? undefined,
    options: toOptions(q.options),
    correctOptionIndex: q.correctOptionIndex,
    playLimit: q.playLimit ?? undefined,
    points: q.points,
  };
}

// ---- Exams ----
export async function getExams(): Promise<Exam[]> {
  const rows = await prisma.exam.findMany({
    include: {
      template: { include: { sections: { orderBy: { order: "asc" } } } },
      publishedBy: true,
      sectionQuestions: { orderBy: { order: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapExam);
}
export async function examById(id: string): Promise<Exam | null> {
  const e = await prisma.exam.findUnique({
    where: { id },
    include: {
      template: { include: { sections: { orderBy: { order: "asc" } } } },
      publishedBy: true,
      sectionQuestions: { orderBy: { order: "asc" } },
    },
  });
  return e ? mapExam(e) : null;
}
function mapExam(e: {
  id: string;
  templateId: string;
  title: string;
  category: string;
  status: string;
  assignedClass: string;
  window: string | null;
  publishedAt: Date | null;
  template: { level: string; sections: { id: string }[] };
  publishedBy: { name: string };
  sectionQuestions: { sectionId: string; questionId: string }[];
}): Exam {
  const bySection = new Map<string, string[]>();
  for (const sq of e.sectionQuestions) {
    const list = bySection.get(sq.sectionId) ?? [];
    list.push(sq.questionId);
    bySection.set(sq.sectionId, list);
  }
  const sections = e.template.sections.map((s) => ({
    sectionId: s.id,
    questionIds: bySection.get(s.id) ?? [],
  }));
  return {
    id: e.id,
    templateId: e.templateId,
    level: e.template.level as Level,
    category: e.category as Category,
    title: e.title,
    publishedBy: e.publishedBy.name,
    status: e.status as Exam["status"],
    assignedClass: e.assignedClass,
    sections,
    publishedAt: e.publishedAt ? fmtDate(e.publishedAt) : undefined,
    window: e.window ?? undefined,
  };
}

// ---- Attempts ----
export async function getAttempts(): Promise<Attempt[]> {
  const rows = await prisma.attempt.findMany({
    where: { status: "submitted" },
    include: {
      student: true,
      sectionScores: { include: { section: true } },
    },
    orderBy: { submittedAt: "desc" },
  });
  return rows.map(mapAttempt);
}
export async function attemptsForExam(examId: string): Promise<Attempt[]> {
  const rows = await prisma.attempt.findMany({
    where: { examId, status: "submitted" },
    include: { student: true, sectionScores: { include: { section: true } } },
    orderBy: { submittedAt: "desc" },
  });
  return rows.map(mapAttempt);
}
function mapAttempt(a: {
  id: string;
  examId: string;
  studentId: string;
  status: string;
  startedAt: Date;
  submittedAt: Date | null;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  student: { name: string };
  sectionScores: {
    sectionId: string;
    score: number;
    maxScore: number;
    passed: boolean;
    section: { name: string; passThreshold: number };
  }[];
}): Attempt {
  const sectionResults: SectionResult[] = a.sectionScores.map((s) => ({
    sectionId: s.sectionId,
    name: s.section.name,
    score: s.score,
    max: s.maxScore,
    threshold: s.section.passThreshold,
    passed: s.passed,
  }));
  const overallScore = sectionResults.reduce((n, s) => n + s.score, 0);
  const overallMax = sectionResults.reduce((n, s) => n + s.max, 0);
  const overallPass =
    sectionResults.length > 0 && sectionResults.every((s) => s.passed);
  // "flagged" is a derived view state over the persisted proctoring counters.
  const flagged = isFlagged(a.tabSwitchCount, a.fullscreenExitCount);
  const status: Attempt["status"] =
    a.status === "in_progress"
      ? "in_progress"
      : flagged
        ? "flagged"
        : "submitted";
  return {
    id: a.id,
    examId: a.examId,
    studentId: a.studentId,
    studentName: a.student.name,
    startedAt: fmtDateTime(a.startedAt),
    submittedAt: a.submittedAt ? fmtDateTime(a.submittedAt) : undefined,
    tabSwitchCount: a.tabSwitchCount,
    fullscreenExitCount: a.fullscreenExitCount,
    sectionResults,
    overallScore,
    overallMax,
    overallPass,
    status,
  };
}

// ============================================================
// Session-scoped queries (Phase 3)
// ============================================================

const EXAM_INCLUDE = {
  template: { include: { sections: { orderBy: { order: "asc" } } } },
  publishedBy: true,
  sectionQuestions: { orderBy: { order: "asc" } },
} as const;

const ATTEMPT_INCLUDE = {
  student: true,
  sectionScores: { include: { section: true } },
} as const;

/** Published exams — the student "available exams" list. */
export async function getPublishedExams(): Promise<Exam[]> {
  const rows = await prisma.exam.findMany({
    where: { status: "published" },
    include: EXAM_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapExam);
}

/** Published exams in one category — the student per-category list. */
export async function getPublishedExamsByCategory(
  category: Category
): Promise<Exam[]> {
  const rows = await prisma.exam.findMany({
    where: { status: "published", category },
    include: EXAM_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapExam);
}

/** Count of published exams per category — for the student category cards. */
export async function getPublishedCountsByCategory(): Promise<
  Record<Category, number>
> {
  const rows = await prisma.exam.groupBy({
    by: ["category"],
    where: { status: "published" },
    _count: { _all: true },
  });
  const counts = { HIRAGANA: 0, KATAKANA: 0, KANJI: 0, JLPT: 0 } as Record<
    Category,
    number
  >;
  for (const r of rows) counts[r.category as Category] = r._count._all;
  return counts;
}

/** Exams published by a specific teacher/admin. */
export async function getExamsByPublisher(userId: string): Promise<Exam[]> {
  const rows = await prisma.exam.findMany({
    where: { publishedById: userId },
    include: EXAM_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapExam);
}

/** Questions authored by a specific teacher/admin, optionally by category. */
export async function getQuestionsByCreator(
  userId: string,
  category?: Category
): Promise<Question[]> {
  const rows = await prisma.question.findMany({
    where: { createdById: userId, ...(category ? { category } : {}) },
    include: { createdBy: true },
    orderBy: { id: "asc" },
  });
  return rows.map((q) => ({
    id: q.id,
    level: q.level as Level,
    category: q.category as Category,
    sectionType: q.sectionType as QuestionType,
    createdBy: q.createdBy.name,
    promptText: q.promptText,
    promptAudioScript: q.promptAudioScript ?? undefined,
    passage: q.passage ?? undefined,
    options: (q.options as string[]).slice(0, 4) as [string, string, string, string],
    correctOptionIndex: q.correctOptionIndex,
    playLimit: q.playLimit ?? undefined,
    points: q.points,
  }));
}

/** A single student's attempts. */
export async function getAttemptsForStudent(userId: string): Promise<Attempt[]> {
  const rows = await prisma.attempt.findMany({
    where: { studentId: userId, status: "submitted" },
    include: ATTEMPT_INCLUDE,
    orderBy: { submittedAt: "desc" },
  });
  return rows.map(mapAttempt);
}

/** Attempts on exams published by a specific teacher/admin. */
export async function getAttemptsForPublisher(userId: string): Promise<Attempt[]> {
  const rows = await prisma.attempt.findMany({
    where: { exam: { publishedById: userId }, status: "submitted" },
    include: ATTEMPT_INCLUDE,
    orderBy: { submittedAt: "desc" },
  });
  return rows.map(mapAttempt);
}

/** One attempt by id (for the results screen). */
export async function attemptById(id: string): Promise<Attempt | null> {
  const a = await prisma.attempt.findUnique({
    where: { id },
    include: ATTEMPT_INCLUDE,
  });
  return a ? mapAttempt(a) : null;
}
