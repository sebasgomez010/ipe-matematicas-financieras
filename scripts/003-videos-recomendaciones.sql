
ALTER TABLE "recommendation" ADD COLUMN IF NOT EXISTS "videos" JSONB;

ALTER TABLE "recommendation" ADD COLUMN IF NOT EXISTS "videoSearch" TEXT;
