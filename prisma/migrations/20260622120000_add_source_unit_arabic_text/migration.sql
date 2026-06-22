-- Phase 2 bilingual citations: parallel Arabic title/text for a source unit.
-- Nullable + display-only (the English text/title stay the embedded fields).
ALTER TABLE "SourceUnit" ADD COLUMN "titleAr" TEXT;
ALTER TABLE "SourceUnit" ADD COLUMN "textAr" TEXT;
