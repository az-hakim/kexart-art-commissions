-- Achievements: exhibitions, awards and press shown under the About page.
-- One row per achievement; the admin CMS creates, edits, reorders and hides them.

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  description text not null default '',
  year text not null default '',
  image_url text not null default '',
  sort_order integer not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.achievements is 'Exhibitions, awards and press listed on the About page.';
comment on column public.achievements.image_url is 'Storage path in the artworks bucket, or a /public path.';

create index if not exists achievements_sort_idx on public.achievements (sort_order, created_at);

create or replace function public.touch_achievements()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

drop trigger if exists achievements_touch on public.achievements;
create trigger achievements_touch
  before update on public.achievements
  for each row execute function public.touch_achievements();

alter table public.achievements enable row level security;

drop policy if exists "Public read visible achievements" on public.achievements;
create policy "Public read visible achievements" on public.achievements
  for select to anon, authenticated
  using (visible or public.is_admin());

drop policy if exists "Admins manage achievements" on public.achievements;
create policy "Admins manage achievements" on public.achievements
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
