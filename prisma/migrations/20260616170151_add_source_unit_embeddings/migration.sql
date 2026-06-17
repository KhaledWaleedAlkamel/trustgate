-- AlterTable
ALTER TABLE "SourceDependency" ADD COLUMN     "origin" TEXT NOT NULL DEFAULT 'MANUAL';

-- AlterTable
ALTER TABLE "SourceUnit" ADD COLUMN     "embeddedAt" TIMESTAMP(3),
ADD COLUMN     "embedding" DOUBLE PRECISION[],
ADD COLUMN     "embeddingModel" TEXT,
ADD COLUMN     "lifecycleStatus" TEXT NOT NULL DEFAULT 'ACTIVE';
