-- AlterTable
ALTER TABLE "PromptRun"
  ADD COLUMN "executiveSummary" TEXT,
  ADD COLUMN "boundaryNotice" TEXT,
  ADD COLUMN "questionsForReviewer" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
