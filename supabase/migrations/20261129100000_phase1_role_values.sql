-- Phase 1, part 1: role values.
--
-- Postgres cannot use a new enum value in the same transaction that adds it, so the
-- values live in their own migration. Nothing here references them as literals;
-- `is_admin()` compares `role::text` instead, which keeps migration ordering safe.

alter type public.app_role add value if not exists 'super_admin';
alter type public.app_role add value if not exists 'customer';
