-- Optional page numbers for books ("page 120 of 300").
-- The app also adds these columns at first run.
-- The migration is optional.
-- Local command: npm run db:migrate:local
-- Remote command: npm run db:migrate:remote

ALTER TABLE books ADD COLUMN current_page INTEGER;
ALTER TABLE books ADD COLUMN total_pages INTEGER;
