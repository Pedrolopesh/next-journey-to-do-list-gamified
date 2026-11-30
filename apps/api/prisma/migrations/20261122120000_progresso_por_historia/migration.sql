-- Progress per story: each story keeps its own EXP inside the current chapter.
ALTER TABLE "story_progress" ADD COLUMN "exp_in_chapter" INTEGER NOT NULL DEFAULT 0;

-- Keeps what the people already earned: the EXP bar they see today belongs to the active story.
UPDATE "story_progress" AS sp
SET "exp_in_chapter" = us."exp_in_level"
FROM "user_stats" AS us
WHERE sp."user_id" = us."user_id" AND sp."is_active" = true AND sp."completed" = false;
