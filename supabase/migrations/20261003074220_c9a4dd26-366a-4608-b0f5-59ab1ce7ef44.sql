create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "Users see own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.user_roles where role = 'admin') then
    return public.has_role(auth.uid(), 'admin');
  end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), 'admin');
  return true;
end $$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create or replace function public.grant_admin_by_email(_email text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare uid uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  select id into uid from auth.users where lower(email) = lower(_email);
  if uid is null then return false; end if;
  insert into public.user_roles (user_id, role) values (uid, 'admin') on conflict do nothing;
  return true;
end $$;
revoke execute on function public.grant_admin_by_email(text) from public, anon;
grant execute on function public.grant_admin_by_email(text) to authenticated;

create or replace function public.list_admins()
returns table (user_id uuid, email text) language sql stable security definer set search_path = public
as $$
  select r.user_id, u.email::text from public.user_roles r join auth.users u on u.id = r.user_id
  where r.role = 'admin' and public.has_role(auth.uid(), 'admin')
$$;
revoke execute on function public.list_admins() from public, anon;
grant execute on function public.list_admins() to authenticated;

create or replace function public.revoke_admin(_user_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  if _user_id = auth.uid() then raise exception 'You cannot remove yourself'; end if;
  delete from public.user_roles where user_id = _user_id and role = 'admin';
end $$;
revoke execute on function public.revoke_admin(uuid) from public, anon;
grant execute on function public.revoke_admin(uuid) to authenticated;

create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Abstract',
  year int not null default extract(year from now())::int,
  medium text not null default '',
  description text not null default '',
  image_url text not null default '',
  sold boolean not null default false,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.artworks to anon, authenticated;
grant insert, update, delete on public.artworks to authenticated;
grant all on public.artworks to service_role;
alter table public.artworks enable row level security;
create policy "Public read artworks" on public.artworks for select to anon, authenticated using (true);
create policy "Admins manage artworks" on public.artworks for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

insert into public.artworks (title, category, year, medium, image_url, featured, sort_order) values
 ('Fragment No. 7', 'Abstract', 2024, 'Oil on canvas', '/artworks/work-fragment.jpg', true, 1),
 ('Quiet Presence', 'Portrait', 2024, 'Oil on canvas', '/artworks/work-portrait.jpg', true, 2),
 ('Horizon Study', 'Landscape', 2023, 'Mixed media', '/artworks/work-horizon.jpg', true, 3);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  hero_eyebrow text not null default 'Contemporary Artist',
  hero_first_name text not null default 'Israt',
  hero_last_name text not null default 'Rahman',
  hero_intro text not null default 'Abstract and contemporary works exploring identity, memory, and the spaces between. Based in Dhaka, exhibited worldwide.',
  about_title text not null default 'Israt Rahman',
  about_bio text not null default 'Working from a studio in Dhaka, Israt builds paintings that hold tension between abstraction and figure. Her practice begins with memory and ends in color — a slow, deliberate process of layering, scraping, and returning.

Each brushstroke tells a story; each canvas holds a piece of a larger conversation about identity and belonging. Her work has been shown in regional galleries and collected privately across three continents.',
  commission_intro text not null default 'I accept commissions for portraits, abstract pieces, and custom works. Tell me about your project and I''ll respond within 48 hours.',
  availability text not null default 'Open for 2026',
  turnaround text not null default '4–6 weeks',
  starting_price text not null default '$400',
  contact_email text not null default 'studio@isratart.com',
  instagram_url text not null default '',
  behance_url text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Public read settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.site_settings for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.site_settings (id) values (1);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 255),
  inquiry_type text not null default 'General Inquiry' check (char_length(inquiry_type) <= 60),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new','in_discussion','accepted','in_progress','completed','declined')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
grant insert on public.commissions to anon, authenticated;
grant select, update, delete on public.commissions to authenticated;
grant all on public.commissions to service_role;
alter table public.commissions enable row level security;
create policy "Anyone can submit" on public.commissions for insert to anon, authenticated
  with check (status = 'new' and notes = '');
create policy "Admins read commissions" on public.commissions for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update commissions" on public.commissions for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete commissions" on public.commissions for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "Anyone can view artwork images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'artworks');
create policy "Admins upload artwork images" on storage.objects for insert to authenticated
  with check (bucket_id = 'artworks' and public.has_role(auth.uid(), 'admin'));
create policy "Admins update artwork images" on storage.objects for update to authenticated
  using (bucket_id = 'artworks' and public.has_role(auth.uid(), 'admin'));
create policy "Admins delete artwork images" on storage.objects for delete to authenticated
  using (bucket_id = 'artworks' and public.has_role(auth.uid(), 'admin'));