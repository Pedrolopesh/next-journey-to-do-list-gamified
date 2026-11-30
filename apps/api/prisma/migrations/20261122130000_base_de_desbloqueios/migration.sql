-- Base for unlocks (clothes, accessories, patches, modifiers, stories): what the item is and how
-- it was obtained. Existing rows keep the old meaning (an outfit unlocked by an achievement).
ALTER TABLE "user_cosmetics" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'outfit';
ALTER TABLE "user_cosmetics" ADD COLUMN "source_type" TEXT NOT NULL DEFAULT 'achievement';
