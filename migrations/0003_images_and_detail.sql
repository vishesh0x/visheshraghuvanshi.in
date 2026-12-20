-- Optional images with alt text, and plan notes for life list detail
-- pages. The app also adds these columns itself on first use
-- (ensureSchema in src/lib/schema.ts), so a database the app has
-- already upgraded does not need this file; running it there will
-- fail on the first duplicate column, which is harmless to skip.
ALTER TABLE life_items ADD COLUMN plan_notes TEXT NOT NULL DEFAULT '';
ALTER TABLE life_items ADD COLUMN cover_image_key TEXT;
ALTER TABLE life_items ADD COLUMN cover_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE life_items ADD COLUMN proof_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE books ADD COLUMN cover_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE drawings ADD COLUMN image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE milestones ADD COLUMN image_alt TEXT NOT NULL DEFAULT '';
