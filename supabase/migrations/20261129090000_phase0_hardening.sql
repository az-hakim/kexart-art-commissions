-- Phase 0 hardening.
--
-- 1. has_role() is called from RLS policies that anon also evaluates
--    (for example the testimonials read policy). Migration 20261003074241
--    revoked EXECUTE from anon, which makes those public reads fail with
--    "permission denied for function has_role". The function is stable,
--    security definer, and returns false for a null uid, so granting EXECUTE
--    back to anon leaks nothing: it only answers "does user X have role Y?".
grant execute on function public.has_role(uuid, public.app_role) to anon;

-- 2. The artworks storage bucket was configured outside migrations.
--    Create it idempotently so a fresh project has working uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artworks',
  'artworks',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
