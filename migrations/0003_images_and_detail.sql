-- Optional images have alternative text.
-- Life list detail pages have plan notes.
-- The app adds the columns at the first run.
-- See ensureSchema in src/lib/schema.ts.
-- A database with the columns does not need this file.
-- The file can fail on a duplicate column.
-- Skip the file in that case.
ALTER TABLE life_items ADD COLUMN plan_notes TEXT NOT NULL DEFAULT '';
ALTER TABLE life_items ADD COLUMN cover_image_key TEXT;
ALTER TABLE life_items ADD COLUMN cover_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE life_items ADD COLUMN proof_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE books ADD COLUMN cover_image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE drawings ADD COLUMN image_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE milestones ADD COLUMN image_alt TEXT NOT NULL DEFAULT '';
