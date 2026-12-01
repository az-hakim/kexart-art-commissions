-- Placeholder for a migration that exists only in the linked project's history.
--
-- The Supabase project this site is linked to is shared with another application, and
-- its migration `20261103090000` was recorded there before this repository tracked
-- migrations. The CLI refuses to push while the remote history holds a version without
-- a local file, so this no-op keeps `supabase db push` working without deleting the
-- other app's history row. Everything this site needs lives in the other migrations;
-- do not add schema changes here.

select 1;
