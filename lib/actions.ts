"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { requireRole, AuthzError } from "./authz";
import { sanitizeText, sanitizeRequired, clampInt } from "./sanitize";
import { scoreAttempt } from "./scoring";
import {
  overallBudgetMs,
  isAttemptAbandoned,
  isSectionExpired,
} from "./examRules";
import type {
  Category,
  Level,
  QuestionType,
  ReviewQuestion,
  ReviewSection,
} from "./types";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof AuthzError) return { ok: false, error: e.message };
  console.error("[action error]", e);
  return { ok: false, error: "Something went wrong. Please try again." };
}

// ---------------------------------------------------------------------------
// Templates (admin)
// ---------------------------------------------------------------------------
export interface SectionInput {
  name: string;
  timeLimitMinutes: number;
  questionCount: number;
  passThreshold: number;
  maxPoints: number;
  questionType: QuestionType;
}
export async function createTemplate(input: {
  level: Level;
  name: string;
  sections: SectionInput[];
}): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await requireRole("admin");
    const name = sanitizeRequired(input.name, 120);
    if (!name) return { ok: false, error: "Template name is required." };
    if (!input.sections?.length)
      return { ok: false, error: "Add at least one section." };

    const tpl = await prisma.template.create({
      data: {
        level: input.level,
        name,
        createdById: admin.id,
        sections: {
          create: input.sections.map((s, i) => ({
            name: sanitizeText(s.name, 80) || `Section ${i + 1}`,
            order: i + 1,
            timeLimitMinutes: clampInt(s.timeLimitMinutes, 1, 300, 30),
            questionCount: clampInt(s.questionCount, 1, 100, 10),
            passThreshold: clampInt(s.passThreshold, 0, 1000, 19),
            maxPoints: clampInt(s.maxPoints, 1, 1000, 60),
            questionType: s.questionType,
          })),
        },
      },
    });
    revalidatePath("/admin/templates");
    revalidatePath("/admin");
    return { ok: true, data: { id: tpl.id } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Questions (teacher, admin)
// ---------------------------------------------------------------------------
export interface QuestionInput {
  level: Level;
  category?: Category;
  sectionType: QuestionType;
  promptText: string;
  promptAudioScript?: string;
  passage?: string;
  options: string[];
  correctOptionIndex: number;
  points: number;
  playLimit?: number | null;
}
export async function createQuestion(
  input: QuestionInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("teacher", "admin");
    const promptText = sanitizeRequired(input.promptText, 2000);
    if (!promptText) return { ok: false, error: "Question prompt is required." };
    const options = (input.options ?? []).map((o) => sanitizeText(o, 500));
    if (options.length !== 4 || options.some((o) => !o))
      return { ok: false, error: "All four options are required." };

    const q = await prisma.question.create({
      data: {
        level: input.level,
        category: input.category ?? "JLPT",
        sectionType: input.sectionType,
        createdById: user.id,
        promptText,
        promptAudioScript:
          input.sectionType === "listening"
            ? sanitizeText(input.promptAudioScript, 4000) || null
            : null,
        passage:
          input.sectionType === "reading"
            ? sanitizeText(input.passage, 4000) || null
            : null,
        options,
        correctOptionIndex: clampInt(input.correctOptionIndex, 0, 3, 0),
        points: clampInt(input.points, 1, 100, 4),
        playLimit:
          input.playLimit != null ? clampInt(input.playLimit, 1, 10, 1) : null,
      },
    });
    revalidatePath("/teacher/questions");
    return { ok: true, data: { id: q.id } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Build + publish exam (teacher, admin)
// ---------------------------------------------------------------------------
export interface PublishExamInput {
  templateId: string;
  title: string;
  assignedClass: string;
  status?: "draft" | "published";
  slots: { sectionId: string; questionIds: string[] }[];
  newQuestions?: (QuestionInput & { tempId: string })[];
}
export async function publishExam(
  input: PublishExamInput
): Promise<ActionResult<{ examId: string }>> {
  try {
    const user = await requireRole("teacher", "admin");
    const title = sanitizeRequired(input.title, 160);
    if (!title) return { ok: false, error: "Exam title is required." };
    const template = await prisma.template.findUnique({
      where: { id: input.templateId },
      select: { id: true, category: true },
    });
    if (!template) return { ok: false, error: "Template not found." };
    const category = template.category;

    // Build inline-question rows with PRE-GENERATED ids (so we can link them
    // without a per-row round-trip), validating before the transaction.
    const tempToReal = new Map<string, string>();
    const newRows = (input.newQuestions ?? []).map((nq) => {
      const promptText = sanitizeRequired(nq.promptText, 2000);
      const options = (nq.options ?? []).map((o) => sanitizeText(o, 500));
      if (!promptText || options.length !== 4 || options.some((o) => !o)) {
        throw new AuthzError("A new question is missing its prompt or options.");
      }
      const id: string = randomUUID();
      tempToReal.set(nq.tempId, id);
      return {
        id,
        level: nq.level,
        category,
        sectionType: nq.sectionType,
        createdById: user.id,
        promptText,
        promptAudioScript:
          nq.sectionType === "listening"
            ? sanitizeText(nq.promptAudioScript, 4000) || null
            : null,
        passage:
          nq.sectionType === "reading"
            ? sanitizeText(nq.passage, 4000) || null
            : null,
        options,
        correctOptionIndex: clampInt(nq.correctOptionIndex, 0, 3, 0),
        points: clampInt(nq.points, 1, 100, 4),
      };
    });

    // Few queries + a generous timeout: the per-row loops used to blow past
    // Prisma's default 5s interactive-transaction limit on a slow remote DB.
    const examId = await prisma.$transaction(
      async (tx) => {
        if (newRows.length) await tx.question.createMany({ data: newRows });
        const exam = await tx.exam.create({
          data: {
            templateId: input.templateId,
            publishedById: user.id,
            title,
            category,
            assignedClass: sanitizeText(input.assignedClass, 120),
            status: input.status ?? "published",
            publishedAt: input.status === "draft" ? null : new Date(),
            window: input.status === "draft" ? null : "Open now",
          },
        });
        const esqRows = input.slots.flatMap((slot) =>
          slot.questionIds.map((qid, order) => ({
            examId: exam.id,
            sectionId: slot.sectionId,
            questionId: tempToReal.get(qid) ?? qid,
            order,
          }))
        );
        if (esqRows.length)
          await tx.examSectionQuestion.createMany({ data: esqRows });
        return exam.id;
      },
      { timeout: 20000, maxWait: 10000 }
    );

    revalidatePath("/teacher");
    revalidatePath("/teacher/results");
    revalidatePath("/student");
    revalidatePath("/admin");
    return { ok: true, data: { examId } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Publish a FLAT (Hiragana / Katakana / Kanji) exam (teacher, admin)
//
// Flat categories have no admin templates: the teacher sets one time limit and
// one pass mark right here. We model the test as a Template with a SINGLE
// Section so the whole exam engine, scoring, proctoring and results machinery
// run unchanged — a one-section exam is simply a single timed list.
// ---------------------------------------------------------------------------
export interface PublishFlatExamInput {
  category: Category;
  title: string;
  assignedClass: string;
  timeLimitMinutes: number;
  passPercent: number; // 0–100; converted to a raw-points threshold
  status?: "draft" | "published";
  questionIds: string[]; // ordered; may reference bank ids and/or tempIds
  newQuestions?: (QuestionInput & { tempId: string })[];
}
export async function publishFlatExam(
  input: PublishFlatExamInput
): Promise<ActionResult<{ examId: string }>> {
  try {
    const user = await requireRole("teacher", "admin");
    if (input.category === "JLPT" || !["HIRAGANA", "KATAKANA", "KANJI"].includes(input.category))
      return { ok: false, error: "Use the JLPT builder for JLPT exams." };
    const title = sanitizeRequired(input.title, 160);
    if (!title) return { ok: false, error: "Test name is required." };

    const timeLimitMinutes = clampInt(input.timeLimitMinutes, 1, 300, 15);
    const passPercent = clampInt(input.passPercent, 0, 100, 60);

    // Validate inline questions up front.
    const news = input.newQuestions ?? [];
    for (const nq of news) {
      const p = sanitizeRequired(nq.promptText, 2000);
      const opts = (nq.options ?? []).map((o) => sanitizeText(o, 500));
      if (!p || opts.length !== 4 || opts.some((o) => !o))
        return { ok: false, error: "A new question is missing its prompt or options." };
    }
    if (input.questionIds.length === 0)
      return { ok: false, error: "Add at least one question." };

    const category = input.category;
    const label = { HIRAGANA: "Hiragana", KATAKANA: "Katakana", KANJI: "Kanji" }[
      category as "HIRAGANA" | "KATAKANA" | "KANJI"
    ];

    // Build inline-question rows with PRE-GENERATED ids so we can link them and
    // total points without per-row round-trips inside the transaction.
    const tempToReal = new Map<string, string>();
    const newRows = news.map((nq) => {
      const id: string = randomUUID();
      tempToReal.set(nq.tempId, id);
      return {
        id,
        level: "N5" as const, // unused for flat categories
        category,
        sectionType: "vocab" as const, // unused for flat categories
        createdById: user.id,
        promptText: sanitizeRequired(nq.promptText, 2000)!,
        options: (nq.options ?? []).map((o) => sanitizeText(o, 500)),
        correctOptionIndex: clampInt(nq.correctOptionIndex, 0, 3, 0),
        points: clampInt(nq.points, 1, 100, 4),
        promptAudioScript: nq.promptAudioScript
          ? sanitizeText(nq.promptAudioScript, 4000) || null
          : null,
      };
    });
    const orderedIds = input.questionIds.map((id) => tempToReal.get(id) ?? id);

    // Total the points for maxPoints: new questions from input, bank questions
    // via a single read outside the transaction.
    const newIds = new Set(newRows.map((r) => r.id));
    const bankIds = orderedIds.filter((id) => !newIds.has(id));
    const bankPoints = bankIds.length
      ? await prisma.question.findMany({
          where: { id: { in: bankIds } },
          select: { id: true, points: true },
        })
      : [];
    const pointsById = new Map<string, number>([
      ...newRows.map((r) => [r.id, r.points] as [string, number]),
      ...bankPoints.map((q) => [q.id, q.points] as [string, number]),
    ]);
    const maxPoints = orderedIds.reduce((n, id) => n + (pointsById.get(id) ?? 0), 0);
    const passThreshold = Math.round((passPercent / 100) * maxPoints);

    const examId = await prisma.$transaction(
      async (tx) => {
        if (newRows.length) await tx.question.createMany({ data: newRows });

        const template = await tx.template.create({
          data: {
            level: "N5", // unused for flat categories
            category,
            name: title,
            createdById: user.id,
            sections: {
              create: [
                {
                  name: label,
                  order: 1,
                  timeLimitMinutes,
                  questionCount: orderedIds.length,
                  passThreshold,
                  maxPoints: maxPoints || 1,
                  questionType: "vocab",
                },
              ],
            },
          },
          include: { sections: true },
        });
        const sectionId = template.sections[0].id;

        const exam = await tx.exam.create({
          data: {
            templateId: template.id,
            publishedById: user.id,
            title,
            category,
            assignedClass: sanitizeText(input.assignedClass, 120),
            status: input.status ?? "published",
            publishedAt: input.status === "draft" ? null : new Date(),
            window: input.status === "draft" ? null : "Open now",
          },
        });
        await tx.examSectionQuestion.createMany({
          data: orderedIds.map((qid, order) => ({
            examId: exam.id,
            sectionId,
            questionId: qid,
            order,
          })),
        });
        return exam.id;
      },
      { timeout: 20000, maxWait: 10000 }
    );

    revalidatePath("/teacher");
    revalidatePath("/teacher/results");
    revalidatePath("/student");
    revalidatePath("/admin");
    return { ok: true, data: { examId } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Users (admin)
// ---------------------------------------------------------------------------
export async function createUser(input: {
  name: string;
  email: string;
  role: "teacher" | "student";
  password: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    await requireRole("admin");
    const name = sanitizeRequired(input.name, 120);
    const email = sanitizeText(input.email, 200).toLowerCase();
    if (!name) return { ok: false, error: "Name is required." };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return { ok: false, error: "Enter a valid email address." };
    if (input.role !== "teacher" && input.role !== "student")
      return { ok: false, error: "Role must be teacher or student." };

    // No shared default: a known starting password means every account that
    // hasn't been touched since creation shares one credential.
    const password = String(input.password ?? "");
    if (password.length < 8)
      return { ok: false, error: "Set a password of at least 8 characters." };
    if (password.length > 200)
      return { ok: false, error: "Password is too long." };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return { ok: false, error: "That email is already registered." };

    const passwordHash = await bcrypt.hash(password, 12);
    const u = await prisma.user.create({
      data: { name, email, role: input.role, passwordHash, active: true },
    });
    revalidatePath("/admin/users");
    return { ok: true, data: { id: u.id } };
  } catch (e) {
    return fail(e);
  }
}

export async function setUserActive(input: {
  userId: string;
  active: boolean;
}): Promise<ActionResult> {
  try {
    const admin = await requireRole("admin");
    if (input.userId === admin.id)
      return { ok: false, error: "You can't deactivate your own account." };
    await prisma.user.update({
      where: { id: input.userId },
      data: { active: input.active },
    });
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function resetPassword(input: {
  userId: string;
  password: string;
}): Promise<ActionResult> {
  try {
    await requireRole("admin");
    const password = String(input.password ?? "");
    if (password.length < 8)
      return { ok: false, error: "Password must be at least 8 characters." };
    if (password.length > 200)
      return { ok: false, error: "Password is too long." };
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: input.userId },
      data: { passwordHash },
    });
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Attempts (student) — server-enforced integrity (Phase 4)
// ---------------------------------------------------------------------------

type AttemptWithExam = NonNullable<
  Awaited<ReturnType<typeof loadAttemptFull>>
>;
function loadAttemptFull(attemptId: string) {
  // Select ONLY what scoring/auto-submit needs — skip heavy fields (prompts,
  // options, passages) so submit stays fast over a slow connection.
  return prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      studentId: true,
      status: true,
      startedAt: true,
      answers: { select: { questionId: true, isCorrect: true } },
      exam: {
        select: {
          template: {
            select: {
              sections: {
                select: {
                  id: true,
                  order: true,
                  maxPoints: true,
                  passThreshold: true,
                  timeLimitMinutes: true,
                },
                orderBy: { order: "asc" },
              },
            },
          },
          sectionQuestions: {
            select: {
              sectionId: true,
              questionId: true,
              question: { select: { points: true } },
            },
          },
        },
      },
    },
  });
}

/** Idempotent server-authoritative scoring + finalize. Safe to call twice. */
async function finalizeAttempt(attempt: AttemptWithExam): Promise<void> {
  if (attempt.status === "submitted") return;

  const correct = new Set(
    attempt.answers.filter((a) => a.isCorrect).map((a) => a.questionId)
  );
  const scores = scoreAttempt(
    attempt.exam.template.sections.map((s) => ({
      id: s.id,
      maxPoints: s.maxPoints,
      passThreshold: s.passThreshold,
    })),
    attempt.exam.sectionQuestions.map((sq) => ({
      sectionId: sq.sectionId,
      questionId: sq.questionId,
      points: sq.question.points,
    })),
    correct
  ).sections;

  // Idempotency guard WITHOUT an interactive transaction (fewer round-trips →
  // much faster on a remote DB): only the caller that flips in_progress→submitted
  // proceeds to write scores. proctoring counts are persisted incrementally
  // (recordProctorEvent), so we never overwrite them here.
  const claimed = await prisma.attempt.updateMany({
    where: { id: attempt.id, status: "in_progress" },
    data: {
      status: "submitted",
      submittedAt: new Date(),
      currentSectionId: null,
      currentSectionStartedAt: null,
      currentSectionDeadline: null,
    },
  });
  if (claimed.count === 0) return; // already finalized elsewhere

  await prisma.attemptSectionScore.deleteMany({ where: { attemptId: attempt.id } });
  await prisma.attemptSectionScore.createMany({
    data: scores.map((s) => ({ attemptId: attempt.id, ...s })),
  });

  revalidatePath("/student/results");
  revalidatePath("/teacher/results");
  revalidatePath("/admin/results");
}

/** Check-on-next-request auto-submit: if an in-progress attempt has blown past
 *  its total budget, score and submit whatever was saved. Returns true if it
 *  auto-submitted. */
async function maybeAutoSubmit(attempt: AttemptWithExam): Promise<boolean> {
  if (attempt.status === "submitted") return false;
  const budget = overallBudgetMs(
    attempt.exam.template.sections.map((s) => s.timeLimitMinutes)
  );
  if (!isAttemptAbandoned(attempt.startedAt.getTime(), budget, Date.now()))
    return false;
  await finalizeAttempt(attempt);
  return true;
}

export async function startAttempt(
  examId: string
): Promise<ActionResult<{ attemptId: string; resumed: boolean }>> {
  try {
    const user = await requireRole("student");
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { status: true },
    });
    if (!exam || exam.status !== "published")
      return { ok: false, error: "This exam is not available." };

    const resume = async (attemptId: string) => {
      // If it's been abandoned past its budget, auto-submit it and resume→result.
      const full = await loadAttemptFull(attemptId);
      if (full) await maybeAutoSubmit(full);
      return { ok: true as const, data: { attemptId, resumed: true } };
    };

    const existing = await prisma.attempt.findFirst({
      where: { examId, studentId: user.id, status: "in_progress" },
      orderBy: { startedAt: "desc" },
    });
    if (existing) return resume(existing.id);

    // This read-then-create is a race: a double-click or a second tab can get
    // past the check above before either write lands. The partial unique index
    // `Attempt_one_in_progress_per_student_exam` makes the loser's insert fail
    // rather than creating a second attempt to split the student's answers
    // across — so a P2002 here means "someone else just created it", and the
    // right answer is to resume theirs.
    try {
      const attempt = await prisma.attempt.create({
        data: { examId, studentId: user.id, status: "in_progress" },
      });
      return { ok: true, data: { attemptId: attempt.id, resumed: false } };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      ) {
        const winner = await prisma.attempt.findFirst({
          where: { examId, studentId: user.id, status: "in_progress" },
          orderBy: { startedAt: "desc" },
        });
        if (winner) return resume(winner.id);
      }
      throw e;
    }
  } catch (e) {
    return fail(e);
  }
}

/** Arm a section's server clock. Returns the authoritative deadline (epoch ms)
 *  the client counts down to.
 *
 *  Deliberately NOT a "restart": an armed section keeps the deadline it was
 *  first given, and a section earlier than the current one can't be armed at
 *  all. Without those two rules a student could replay this action to reset the
 *  countdown, or re-open a finished section, and buy unlimited time inside it. */
export async function beginSection(input: {
  attemptId: string;
  sectionId: string;
}): Promise<ActionResult<{ deadline: number }>> {
  try {
    const user = await requireRole("student");
    const attempt = await prisma.attempt.findUnique({
      where: { id: input.attemptId },
      select: {
        studentId: true,
        status: true,
        examId: true,
        currentSectionId: true,
        currentSectionDeadline: true,
        exam: { select: { templateId: true } },
      },
    });
    if (!attempt || attempt.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };
    if (attempt.status === "submitted")
      return { ok: false, error: "This attempt is already submitted." };

    // Already armed for this same section → hand back the original deadline.
    // A reload or a double-click must never buy more time.
    if (
      attempt.currentSectionId === input.sectionId &&
      attempt.currentSectionDeadline
    ) {
      return {
        ok: true,
        data: { deadline: attempt.currentSectionDeadline.getTime() },
      };
    }

    // The section must belong to THIS attempt's exam.
    const section = await prisma.section.findUnique({
      where: { id: input.sectionId },
      select: { timeLimitMinutes: true, order: true, templateId: true },
    });
    if (!section || section.templateId !== attempt.exam.templateId)
      return { ok: false, error: "Section not found." };

    // No going back to an earlier section.
    if (attempt.currentSectionId) {
      const current = await prisma.section.findUnique({
        where: { id: attempt.currentSectionId },
        select: { order: true },
      });
      if (current && section.order < current.order)
        return { ok: false, error: "That section is already finished." };
    }

    const startedAt = new Date();
    const deadline = startedAt.getTime() + section.timeLimitMinutes * 60_000;
    await prisma.attempt.update({
      where: { id: input.attemptId },
      data: {
        currentSectionId: input.sectionId,
        currentSectionStartedAt: startedAt,
        currentSectionDeadline: new Date(deadline),
      },
    });
    return { ok: true, data: { deadline } };
  } catch (e) {
    return fail(e);
  }
}

/** Mark arrival at a section's intro (advanced to it, clock not yet started) so
 *  a reload resumes at the right section instead of a finished one.
 *
 *  This clears the stored deadline, which is also how a student could disarm
 *  the clock they are currently sitting under — saveAnswer has nothing to
 *  enforce once the deadline is null. So it only accepts a move FORWARD to a
 *  later section; it can't be aimed at the live one. */
export async function enterSectionIntro(input: {
  attemptId: string;
  sectionId: string;
}): Promise<ActionResult> {
  try {
    const user = await requireRole("student");
    const attempt = await prisma.attempt.findUnique({
      where: { id: input.attemptId },
      select: {
        studentId: true,
        status: true,
        currentSectionId: true,
        exam: { select: { templateId: true } },
      },
    });
    if (!attempt || attempt.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };
    if (attempt.status === "submitted")
      return { ok: false, error: "This attempt is already submitted." };

    const section = await prisma.section.findUnique({
      where: { id: input.sectionId },
      select: { order: true, templateId: true },
    });
    if (!section || section.templateId !== attempt.exam.templateId)
      return { ok: false, error: "Section not found." };

    if (attempt.currentSectionId) {
      const current = await prisma.section.findUnique({
        where: { id: attempt.currentSectionId },
        select: { order: true },
      });
      // Strictly forward: re-entering the intro of the section you are sitting
      // would null its deadline and lift the time limit.
      if (current && section.order <= current.order)
        return { ok: false, error: "That section is already in progress." };
    }

    await prisma.attempt.update({
      where: { id: input.attemptId },
      data: {
        currentSectionId: input.sectionId,
        currentSectionStartedAt: null,
        currentSectionDeadline: null,
      },
    });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export interface AttemptState {
  status: "in_progress" | "submitted";
  examId: string;
  currentSectionId: string | null;
  sectionDeadline: number | null; // epoch ms, from the server clock
  answers: Record<string, number>;
}
/** Recovery: what the client needs to resume exactly where it left off. Also
 *  performs the check-on-next-request auto-submit. */
export async function getAttemptState(input: {
  attemptId: string;
}): Promise<ActionResult<AttemptState>> {
  try {
    const user = await requireRole("student");
    const full = await loadAttemptFull(input.attemptId);
    if (!full || full.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };

    await maybeAutoSubmit(full);

    // Re-read minimal state (status/section may have changed on auto-submit).
    const a = await prisma.attempt.findUnique({
      where: { id: input.attemptId },
      include: { answers: { select: { questionId: true, selectedOptionIndex: true } } },
    });
    if (!a) return { ok: false, error: "Attempt not found." };

    const sectionDeadline =
      a.status === "in_progress" && a.currentSectionDeadline
        ? a.currentSectionDeadline.getTime()
        : null;
    const answers: Record<string, number> = {};
    for (const ans of a.answers) answers[ans.questionId] = ans.selectedOptionIndex;

    return {
      ok: true,
      data: {
        status: a.status as "in_progress" | "submitted",
        examId: a.examId,
        currentSectionId: a.currentSectionId,
        sectionDeadline,
        answers,
      },
    };
  } catch (e) {
    return fail(e);
  }
}

export async function saveAnswer(input: {
  attemptId: string;
  questionId: string;
  selectedOptionIndex: number;
}): Promise<ActionResult> {
  try {
    const user = await requireRole("student");
    const attempt = await prisma.attempt.findUnique({
      where: { id: input.attemptId },
      select: {
        studentId: true,
        status: true,
        examId: true,
        currentSectionId: true,
        currentSectionDeadline: true,
      },
    });
    if (!attempt || attempt.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };
    if (attempt.status === "submitted")
      return { ok: false, error: "This attempt is already submitted." };

    // A section must actually be armed. Previously a null deadline meant the
    // expiry check below simply didn't run, so disarming the clock disabled
    // the time limit rather than closing the exam.
    if (!attempt.currentSectionId || !attempt.currentSectionDeadline)
      return { ok: false, error: "No section is in progress." };

    // Server-authoritative deadline (stored on the attempt at beginSection):
    // reject answers submitted after the active section's clock.
    if (isSectionExpired(attempt.currentSectionDeadline.getTime(), Date.now()))
      return { ok: false, error: "That section's time is up." };

    // The question must belong to THIS exam and to the section whose clock is
    // running. Without this a student could answer a later section's questions
    // during an earlier one and spend the whole exam budget on any single
    // section — per-section timing would be advisory only.
    const slot = await prisma.examSectionQuestion.findFirst({
      where: {
        examId: attempt.examId,
        questionId: input.questionId,
        sectionId: attempt.currentSectionId,
      },
      select: { id: true },
    });
    if (!slot)
      return { ok: false, error: "That question isn't in the current section." };

    const q = await prisma.question.findUnique({
      where: { id: input.questionId },
      select: { correctOptionIndex: true },
    });
    if (!q) return { ok: false, error: "Question not found." };
    const selectedOptionIndex = clampInt(input.selectedOptionIndex, 0, 3, 0);
    const isCorrect = selectedOptionIndex === q.correctOptionIndex;

    await prisma.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: input.attemptId,
          questionId: input.questionId,
        },
      },
      create: {
        attemptId: input.attemptId,
        questionId: input.questionId,
        selectedOptionIndex,
        isCorrect,
      },
      update: { selectedOptionIndex, isCorrect },
    });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function submitAttempt(input: {
  attemptId: string;
}): Promise<ActionResult<{ attemptId: string }>> {
  try {
    const user = await requireRole("student");
    const attempt = await loadAttemptFull(input.attemptId);
    if (!attempt || attempt.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };

    // Idempotent: finalize returns immediately if already submitted.
    await finalizeAttempt(attempt);
    return { ok: true, data: { attemptId: attempt.id } };
  } catch (e) {
    return fail(e);
  }
}

/** Persist a proctoring event the instant it happens (survives a crash).
 *  Fire-and-forget from the client. */
export async function recordProctorEvent(input: {
  attemptId: string;
  type: "tab" | "fullscreen";
}): Promise<ActionResult> {
  try {
    const user = await requireRole("student");
    const attempt = await prisma.attempt.findUnique({
      where: { id: input.attemptId },
      select: { studentId: true, status: true },
    });
    if (!attempt || attempt.studentId !== user.id)
      return { ok: false, error: "Attempt not found." };
    if (attempt.status === "submitted") return { ok: true }; // ignore after submit

    await prisma.attempt.update({
      where: { id: input.attemptId },
      data:
        input.type === "tab"
          ? { tabSwitchCount: { increment: 1 } }
          : { fullscreenExitCount: { increment: 1 } },
    });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Read helpers callable from client components (Phase 3 hydration)
// ---------------------------------------------------------------------------
import {
  getQuestionsByCreator,
  getTemplates as _getTemplates,
} from "./data";
import type { Question, Template } from "./types";
import { parseQuestionsText, type DocxParseResult } from "./docxParse";

// ---------------------------------------------------------------------------
// DOCX bulk import (teacher, admin) — extract text server-side then parse.
// Returns parsed drafts for the builder to review; nothing is persisted here.
// ---------------------------------------------------------------------------

const XML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};
function decodeXml(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (m) => XML_ENTITIES[m]);
}

/** Pull plain text out of a .docx using jszip — much lighter/faster than mammoth.
 *  Handles both paragraph-separated docs AND single-paragraph docs that use line
 *  breaks (<w:br/>), which Word (esp. on Mac) or pasted text often produce. */
/** Uncompressed ceiling for word/document.xml. The 5 MB cap on the upload is a
 *  cap on the *compressed* archive: XML compresses ~1000:1, so a well-formed
 *  5 MB .docx can decompress to gigabytes and take the process down before a
 *  single question is parsed. Check the declared size before inflating. */
const MAX_DOCX_XML_BYTES = 40 * 1024 * 1024;

async function extractDocxText(buffer: Buffer): Promise<string> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const entry = zip.file("word/document.xml");
  if (!entry) return "";
  // jszip exposes the central-directory size before inflating.
  const declared = (
    entry as unknown as { _data?: { uncompressedSize?: number } }
  )._data?.uncompressedSize;
  if (typeof declared === "number" && declared > MAX_DOCX_XML_BYTES)
    throw new Error("docx document.xml exceeds the uncompressed size limit");
  const xml = await entry.async("string");
  if (!xml) return "";
  // Convert every line-producing element to a real newline BEFORE stripping
  // tags, then drop all remaining tags so only text nodes (the <w:t> contents)
  // survive alongside those newlines.
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/?>/g, "\t")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:br\b[^>]*\/?>/g, "\n")
    .replace(/<w:cr\b[^>]*\/?>/g, "\n");
  const stripped = withBreaks.replace(/<[^>]+>/g, "");
  return decodeXml(stripped);
}

export async function parseQuestionsDocx(
  formData: FormData
): Promise<ActionResult<DocxParseResult>> {
  try {
    await requireRole("teacher", "admin");
    const file = formData.get("file");
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function")
      return { ok: false, error: "No file was uploaded." };
    const f = file as File;
    if (f.size > 5 * 1024 * 1024)
      return { ok: false, error: "File is too large (max 5 MB)." };
    const name = (f.name || "").toLowerCase();
    if (!name.endsWith(".docx"))
      return { ok: false, error: "Please upload a .docx file." };

    const buffer = Buffer.from(await f.arrayBuffer());
    let text: string;
    try {
      text = await extractDocxText(buffer);
    } catch {
      // Malformed archive, wrong container, or a decompression bomb — one
      // generic message, nothing about why.
      return { ok: false, error: "That file couldn't be read as a .docx." };
    }
    const result = parseQuestionsText(text);
    if (result.questions.length === 0 && result.errors.length === 0)
      return { ok: false, error: "No questions were found in the document." };
    return { ok: true, data: result };
  } catch (e) {
    return fail(e);
  }
}

export async function listMyQuestions(category?: Category): Promise<Question[]> {
  const user = await requireRole("teacher", "admin");
  return getQuestionsByCreator(user.id, category);
}

export async function listTemplates(): Promise<Template[]> {
  await requireRole("teacher", "admin");
  return _getTemplates();
}

export async function updateQuestion(
  input: QuestionInput & { id: string }
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireRole("teacher", "admin");
    const owned = await prisma.question.findUnique({
      where: { id: input.id },
      select: { createdById: true },
    });
    if (!owned) return { ok: false, error: "Question not found." };
    if (user.role !== "admin" && owned.createdById !== user.id)
      return { ok: false, error: "You can only edit your own questions." };

    const promptText = sanitizeRequired(input.promptText, 2000);
    if (!promptText) return { ok: false, error: "Question prompt is required." };
    const options = (input.options ?? []).map((o) => sanitizeText(o, 500));
    if (options.length !== 4 || options.some((o) => !o))
      return { ok: false, error: "All four options are required." };

    await prisma.question.update({
      where: { id: input.id },
      data: {
        level: input.level,
        category: input.category ?? "JLPT",
        sectionType: input.sectionType,
        promptText,
        promptAudioScript:
          input.sectionType === "listening"
            ? sanitizeText(input.promptAudioScript, 4000) || null
            : null,
        passage:
          input.sectionType === "reading"
            ? sanitizeText(input.passage, 4000) || null
            : null,
        options,
        correctOptionIndex: clampInt(input.correctOptionIndex, 0, 3, 0),
        points: clampInt(input.points, 1, 100, 4),
      },
    });
    revalidatePath("/teacher/questions");
    return { ok: true, data: { id: input.id } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Exam room (student) — send questions WITHOUT the correct answer to the client
// ---------------------------------------------------------------------------
export interface TakingQuestion {
  id: string;
  sectionType: QuestionType;
  promptText: string;
  promptAudioScript?: string;
  passage?: string;
  options: [string, string, string, string];
  playLimit?: number;
}
export interface TakingSection {
  id: string;
  name: string;
  order: number;
  timeLimitMinutes: number;
  passThreshold: number;
  maxPoints: number;
  questionType: QuestionType;
  questions: TakingQuestion[];
}
export interface ExamRoom {
  examId: string;
  title: string;
  level: Level;
  category: Category;
  sections: TakingSection[];
}
export async function loadExamRoom(
  examId: string
): Promise<{ ok: true; data: ExamRoom } | { ok: false; error: string }> {
  try {
    await requireRole("student");
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        template: { include: { sections: { orderBy: { order: "asc" } } } },
        sectionQuestions: { orderBy: { order: "asc" }, include: { question: true } },
      },
    });
    if (!exam || exam.status !== "published")
      return { ok: false, error: "This exam is not available." };

    const sections: TakingSection[] = exam.template.sections
      .map((s) => {
        const qs = exam.sectionQuestions
          .filter((sq) => sq.sectionId === s.id)
          .map((sq) => sq.question);
        return {
          id: s.id,
          name: s.name,
          order: s.order,
          timeLimitMinutes: s.timeLimitMinutes,
          passThreshold: s.passThreshold,
          maxPoints: s.maxPoints,
          questionType: s.questionType as QuestionType,
          questions: qs.map((q) => ({
            id: q.id,
            sectionType: q.sectionType as QuestionType,
            promptText: q.promptText,
            promptAudioScript: q.promptAudioScript ?? undefined,
            passage: q.passage ?? undefined,
            options: (q.options as string[]).slice(0, 4) as [
              string,
              string,
              string,
              string,
            ],
            playLimit: q.playLimit ?? undefined,
          })),
        };
      })
      .filter((s) => s.questions.length > 0);

    return {
      ok: true,
      data: {
        examId: exam.id,
        title: exam.title,
        level: exam.template.level as Level,
        category: exam.category as Category,
        sections,
      },
    };
  } catch (e) {
    return fail(e) as { ok: false; error: string };
  }
}

// ---------------------------------------------------------------------------
// Practice mode (student) — unproctored, score-only, NOTHING is persisted.
// Reuses scoreAttempt so practice scoring matches the real exam exactly.
// ---------------------------------------------------------------------------
export interface PracticeSectionResult {
  sectionId: string;
  name: string;
  score: number;
  max: number;
  threshold: number;
  passed: boolean;
}
export interface PracticeResult {
  sections: PracticeSectionResult[];
  overallScore: number;
  overallMax: number;
  overallPass: boolean;
  flat: boolean;
  /** Answer key, returned only alongside a score — i.e. only once the student
   *  has committed answers. loadExamRoom never carries it. */
  review: ReviewSection[];
}
export async function scorePractice(input: {
  examId: string;
  answers: Record<string, number>;
}): Promise<ActionResult<PracticeResult>> {
  try {
    await requireRole("student");
    const exam = await prisma.exam.findUnique({
      where: { id: input.examId },
      include: {
        template: { include: { sections: { orderBy: { order: "asc" } } } },
        sectionQuestions: {
          orderBy: { order: "asc" },
          include: { question: { select: REVIEW_QUESTION_SELECT } },
        },
      },
    });
    if (!exam || exam.status !== "published")
      return { ok: false, error: "This exam is not available." };

    const correct = new Set<string>();
    for (const sq of exam.sectionQuestions) {
      const sel = input.answers[sq.questionId];
      if (sel != null && sel === sq.question.correctOptionIndex)
        correct.add(sq.questionId);
    }

    const scored = scoreAttempt(
      exam.template.sections.map((s) => ({
        id: s.id,
        maxPoints: s.maxPoints,
        passThreshold: s.passThreshold,
      })),
      exam.sectionQuestions.map((sq) => ({
        sectionId: sq.sectionId,
        questionId: sq.questionId,
        points: sq.question.points,
      })),
      correct
    );

    // Only sections that actually carry questions (mirror loadExamRoom).
    const filled = new Set(exam.sectionQuestions.map((sq) => sq.sectionId));
    const meta = new Map(
      exam.template.sections.map((s) => [s.id, { name: s.name, threshold: s.passThreshold }])
    );
    const sections: PracticeSectionResult[] = scored.sections
      .filter((s) => filled.has(s.sectionId))
      .map((s) => ({
        sectionId: s.sectionId,
        name: meta.get(s.sectionId)?.name ?? "Section",
        score: s.score,
        max: s.maxScore,
        threshold: meta.get(s.sectionId)?.threshold ?? 0,
        passed: s.passed,
      }));
    const overallScore = sections.reduce((n, s) => n + s.score, 0);
    const overallMax = sections.reduce((n, s) => n + s.max, 0);
    const overallPass = sections.length > 0 && sections.every((s) => s.passed);

    const review: ReviewSection[] = exam.template.sections
      .map((s) => ({
        sectionId: s.id,
        name: s.name,
        questions: exam.sectionQuestions
          .filter((sq) => sq.sectionId === s.id)
          .map((sq) =>
            toReviewQuestion(sq.question, input.answers[sq.questionId] ?? null)
          ),
      }))
      .filter((s) => s.questions.length > 0);

    return {
      ok: true,
      data: {
        sections,
        overallScore,
        overallMax,
        overallPass,
        flat: exam.category !== "JLPT",
        review,
      },
    };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Answer review — the ONLY paths that release a correctOptionIndex.
//
// Two independent gates, both enforced server-side:
//   1. the attempt must be `submitted` — never mid-exam, where the answer key
//      would simply be the exam;
//   2. the caller must be entitled to this specific attempt —
//        student → it is their own attempt,
//        teacher → they published the exam it belongs to,
//        admin   → institute-wide, matching /admin/results.
//      A teacher gets nothing for an exam that isn't theirs — for them the test
//      is "published it", not "is staff". The admin blanket is scoped to a role
//      that already reads every attempt's score, student and proctoring record
//      on Institute results, and manages the accounts besides; withholding only
//      the answer key there would be a lock on an open door.
// loadExamRoom deliberately has no equivalent and must never grow one.
// ---------------------------------------------------------------------------

/** Shared select — everything the review UI renders, nothing it doesn't. */
const REVIEW_QUESTION_SELECT = {
  id: true,
  sectionType: true,
  promptText: true,
  promptAudioScript: true,
  passage: true,
  options: true,
  correctOptionIndex: true,
  points: true,
} as const;

function toReviewQuestion(
  q: {
    id: string;
    sectionType: string;
    promptText: string;
    promptAudioScript: string | null;
    passage: string | null;
    options: unknown;
    correctOptionIndex: number;
    points: number;
  },
  selectedIndex: number | null
): ReviewQuestion {
  return {
    id: q.id,
    sectionType: q.sectionType as QuestionType,
    promptText: q.promptText,
    promptAudioScript: q.promptAudioScript ?? undefined,
    passage: q.passage ?? undefined,
    options: (q.options as string[]).slice(0, 4),
    selectedIndex,
    correctIndex: q.correctOptionIndex,
    isCorrect: selectedIndex === q.correctOptionIndex,
    points: q.points,
  };
}

export async function getAttemptReview(
  attemptId: string
): Promise<ActionResult<ReviewSection[]>> {
  try {
    const user = await requireRole("student", "teacher", "admin");
    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      select: {
        studentId: true,
        status: true,
        answers: { select: { questionId: true, selectedOptionIndex: true } },
        exam: {
          select: {
            publishedById: true,
            template: {
              select: {
                sections: {
                  orderBy: { order: "asc" },
                  select: { id: true, name: true },
                },
              },
            },
            sectionQuestions: {
              orderBy: { order: "asc" },
              select: {
                sectionId: true,
                question: { select: REVIEW_QUESTION_SELECT },
              },
            },
          },
        },
      },
    });

    // Same message for every refusal — never confirm that an attempt id the
    // caller isn't entitled to happens to exist.
    const denied = { ok: false, error: "Attempt not found." } as const;
    if (!attempt) return denied;
    const entitled =
      user.role === "admin" ||
      (user.role === "student"
        ? attempt.studentId === user.id
        : attempt.exam.publishedById === user.id);
    if (!entitled) return denied;
    if (attempt.status !== "submitted")
      return {
        ok: false,
        error: "Answers are revealed once the attempt is submitted.",
      };

    const chosen = new Map(
      attempt.answers.map((a) => [a.questionId, a.selectedOptionIndex])
    );
    const sections: ReviewSection[] = attempt.exam.template.sections
      .map((s) => ({
        sectionId: s.id,
        name: s.name,
        questions: attempt.exam.sectionQuestions
          .filter((sq) => sq.sectionId === s.id)
          .map((sq) =>
            toReviewQuestion(sq.question, chosen.get(sq.question.id) ?? null)
          ),
      }))
      .filter((s) => s.questions.length > 0);

    return { ok: true, data: sections };
  } catch (e) {
    return fail(e);
  }
}
