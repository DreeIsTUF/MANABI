import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  PEOPLE,
  TEMPLATES,
  QUESTIONS,
  EXAMS,
  ATTEMPTS,
} from "../lib/mock";

const prisma = new PrismaClient();

// All demo accounts share this password (matches the prototype login).
const DEMO_PASSWORD = "genko123";

/**
 * Refuse to run unless explicitly unlocked.
 *
 * This script DELETES EVERY ROW in the database before inserting demo data —
 * on a live institute database that is every account, exam and transcript. It
 * used to be one `npm run db:seed` away at all times.
 */
function assertSeedingAllowed() {
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    console.error(
      "\n  Refusing to seed: this DELETES ALL DATA (users, exams, attempts).\n" +
        "  It is demo data only and must never touch a live institute database.\n\n" +
        "  If this really is a throwaway database, run it as:\n" +
        "    ALLOW_DESTRUCTIVE_SEED=true npm run db:seed\n"
    );
    process.exit(1);
  }
  if (process.env.NODE_ENV === "production") {
    console.error("\n  Refusing to seed with NODE_ENV=production.\n");
    process.exit(1);
  }
}

async function main() {
  assertSeedingAllowed();
  console.log("Seeding JLPT portal database… (DEMO DATA — destructive)");

  // ---- Clean slate (FK-safe order) ----
  await prisma.attemptSectionScore.deleteMany();
  await prisma.attemptAnswer.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.examSectionQuestion.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.question.deleteMany();
  await prisma.section.deleteMany();
  await prisma.template.deleteMany();
  await prisma.user.deleteMany();

  // ---- Users ----
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const nameToId = new Map<string, string>();
  for (const p of PEOPLE) {
    await prisma.user.create({
      data: {
        id: p.id,
        name: p.name,
        email: p.email,
        passwordHash,
        role: p.role,
        active: p.active,
      },
    });
    nameToId.set(p.name, p.id);
  }
  const adminId =
    PEOPLE.find((p) => p.role === "admin")?.id ?? PEOPLE[0].id;
  const userIdByName = (name: string) => nameToId.get(name) ?? adminId;
  console.log(`  · ${PEOPLE.length} users`);

  // ---- Templates + Sections ----
  let sectionCount = 0;
  for (const t of TEMPLATES) {
    await prisma.template.create({
      data: {
        id: t.id,
        level: t.level,
        name: t.name,
        createdById: userIdByName(t.createdBy),
      },
    });
    for (const s of t.sections) {
      await prisma.section.create({
        data: {
          id: s.id,
          templateId: t.id,
          name: s.name,
          order: s.order,
          timeLimitMinutes: s.timeLimitMinutes,
          questionCount: s.questionCount,
          passThreshold: s.passThreshold,
          maxPoints: s.maxPoints,
          questionType: s.questionType,
        },
      });
      sectionCount++;
    }
  }
  console.log(`  · ${TEMPLATES.length} templates, ${sectionCount} sections`);

  // ---- Questions ----
  for (const q of QUESTIONS) {
    await prisma.question.create({
      data: {
        id: q.id,
        level: q.level,
        sectionType: q.sectionType,
        createdById: userIdByName(q.createdBy),
        promptText: q.promptText,
        promptAudioScript: q.promptAudioScript ?? null,
        passage: q.passage ?? null,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        points: q.points,
        playLimit: q.playLimit ?? null,
      },
    });
  }
  console.log(`  · ${QUESTIONS.length} questions`);

  // ---- Exams + ExamSectionQuestion join rows ----
  let esqCount = 0;
  for (const e of EXAMS) {
    await prisma.exam.create({
      data: {
        id: e.id,
        templateId: e.templateId,
        publishedById: userIdByName(e.publishedBy),
        title: e.title,
        status: e.status,
        assignedClass: e.assignedClass,
        window: e.window ?? null,
        publishedAt: e.publishedAt ? new Date(e.publishedAt) : null,
      },
    });
    for (const ref of e.sections) {
      let order = 0;
      for (const questionId of ref.questionIds) {
        await prisma.examSectionQuestion.create({
          data: {
            examId: e.id,
            sectionId: ref.sectionId,
            questionId,
            order: order++,
          },
        });
        esqCount++;
      }
    }
  }
  console.log(`  · ${EXAMS.length} exams, ${esqCount} slotted questions`);

  // ---- Attempts + section scores ----
  let scoreCount = 0;
  for (const a of ATTEMPTS) {
    await prisma.attempt.create({
      data: {
        id: a.id,
        examId: a.examId,
        studentId: a.studentId,
        // "flagged" is a derived view state; persisted status is submitted.
        status: a.status === "in_progress" ? "in_progress" : "submitted",
        startedAt: new Date(a.startedAt),
        submittedAt: a.submittedAt ? new Date(a.submittedAt) : null,
        tabSwitchCount: a.tabSwitchCount,
        fullscreenExitCount: a.fullscreenExitCount,
      },
    });
    for (const s of a.sectionResults) {
      await prisma.attemptSectionScore.create({
        data: {
          attemptId: a.id,
          sectionId: s.sectionId,
          score: s.score,
          maxScore: s.max,
          passed: s.passed,
        },
      });
      scoreCount++;
    }
  }
  console.log(`  · ${ATTEMPTS.length} attempts, ${scoreCount} section scores`);

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
