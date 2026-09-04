-- One in-progress attempt per (exam, student), enforced by the database.
--
-- startAttempt() looked for an existing in-progress attempt and created one if
-- it found none. Under concurrency — a double-click, two tabs, a flaky
-- connection retried — every caller read "none" before any of them wrote, and
-- each created its own attempt. A 30-way concurrent start produced 20 rows;
-- the student's answers would then split across attempts and the result page
-- would score only one of them.
--
-- A partial unique index makes the second insert fail instead, which the action
-- catches and turns into "resume the existing attempt". Partial indexes can't
-- be expressed in the Prisma schema, so this migration is hand-written; the
-- schema carries a matching comment.
CREATE UNIQUE INDEX IF NOT EXISTS "Attempt_one_in_progress_per_student_exam"
  ON "Attempt" ("examId", "studentId")
  WHERE "status" = 'in_progress';
