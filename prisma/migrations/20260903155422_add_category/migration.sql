-- CreateEnum
CREATE TYPE "Category" AS ENUM ('HIRAGANA', 'KATAKANA', 'KANJI', 'JLPT');

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "category" "Category" NOT NULL DEFAULT 'JLPT';

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "category" "Category" NOT NULL DEFAULT 'JLPT';

-- AlterTable
ALTER TABLE "Template" ADD COLUMN     "category" "Category" NOT NULL DEFAULT 'JLPT';

-- CreateIndex
CREATE INDEX "Exam_category_idx" ON "Exam"("category");
