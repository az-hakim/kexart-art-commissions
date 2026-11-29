-- Phase 1, part 2: admin guard.
--
-- 1. One helper answers "is the current user studio staff?", so policies do not repeat
--    the two-role check and a `super_admin` is not locked out of admin-only tables.
-- 2. Every admin policy is recreated against that helper.
-- 3. Role management RPCs are hardened: bootstrap needs a single account, the last
--    admin cannot be removed, and role rows cascade with the auth user.

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role::text in ('admin', 'super_admin')
  )
$$;

-- Safe for anon as well: auth.uid() is null, so this always returns false. It is
-- granted broadly because public read policies may reference it.
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Role management RPCs
-- ---------------------------------------------------------------------------

-- Bootstrap only: allowed while the project has exactly one account and no admin.
create or replace function public.claim_first_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if exists (select 1 from public.user_roles where role::text in ('admin', 'super_admin')) then
    return public.is_admin();
  end if;
  if (select count(*) from auth.users) > 1 then
    raise exception 'An admin already exists. Ask the studio owner for an invitation.';
  end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), 'admin');
  return true;
end;
$$;

revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create or replace function public.grant_admin_by_email(_email text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  target_exists boolean;
begin
  if not public.is_admin() then
    raise exception 'Forbidden';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(_email));
  if uid is null then
    return false;
  end if;
  select exists (select 1 from public.user_roles where user_id = uid) into target_exists;

  -- `user_roles` holds both roles; grant the admin one explicitly.
  insert into public.user_roles (user_id, role)
  values (uid, 'admin')
  on conflict (user_id, role) do nothing;

  return target_exists or true;
end;
$$;

revoke execute on function public.grant_admin_by_email(text) from public, anon;
grant execute on function public.grant_admin_by_email(text) to authenticated;

create or replace function public.list_admins()
returns table (user_id uuid, email text)
language sql
stable
security definer
set search_path = public
as $$
  select r.user_id, u.email::text
  from public.user_roles r
  join auth.users u on u.id = r.user_id
  where r.role::text in ('admin', 'super_admin')
    and public.is_admin()
  order by u.email
$$;

revoke execute on function public.list_admins() from public, anon;
grant execute on function public.list_admins() to authenticated;

create or replace function public.revoke_admin(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining int;
begin
  if not public.is_admin() then
    raise exception 'Forbidden';
  end if;
  if _user_id = auth.uid() then
    raise exception 'You cannot remove yourself';
  end if;

  select count(*) into remaining
  from public.user_roles
  where role::text in ('admin', 'super_admin')
    and user_id <> _user_id;

  if remaining = 0 then
    raise exception 'At least one admin must remain';
  end if;

  delete from public.user_roles
  where user_id = _user_id
    and role::text in ('admin', 'super_admin');
end;
$$;

revoke execute on function public.revoke_admin(uuid) from public, anon;
grant execute on function public.revoke_admin(uuid) to authenticated;

-- Role rows must follow the auth user. Added NOT VALID so a pre-existing orphan row
-- cannot block the migration; new rows are enforced immediately.
alter table public.user_roles
  add constraint user_roles_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade not valid;

-- ---------------------------------------------------------------------------
-- Policies: staff = admin or super_admin
-- ---------------------------------------------------------------------------

drop policy if exists "Users see own roles" on public.user_roles;
create policy "Users see own roles" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage artworks" on public.artworks;
create policy "Admins manage artworks" on public.artworks
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage artwork images" on public.artwork_images;
create policy "Admins manage artwork images" on public.artwork_images
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins update settings" on public.site_settings;
create policy "Admins update settings" on public.site_settings
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read commissions" on public.commissions;
create policy "Admins read commissions" on public.commissions
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins update commissions" on public.commissions;
create policy "Admins update commissions" on public.commissions
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins delete commissions" on public.commissions;
create policy "Admins delete commissions" on public.commissions
  for delete to authenticated using (public.is_admin());

drop policy if exists "Public read visible testimonials" on public.testimonials;
create policy "Public read visible testimonials" on public.testimonials
  for select to anon, authenticated
  using (visible or public.is_admin());

drop policy if exists "Admins manage testimonials" on public.testimonials;
create policy "Admins manage testimonials" on public.testimonials
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read subscribers" on public.newsletter_subscribers;
create policy "Admins read subscribers" on public.newsletter_subscribers
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins delete subscribers" on public.newsletter_subscribers;
create policy "Admins delete subscribers" on public.newsletter_subscribers
  for delete to authenticated using (public.is_admin());

drop policy if exists "Admins upload artwork images" on storage.objects;
create policy "Admins upload artwork images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'artworks' and public.is_admin());

drop policy if exists "Admins update artwork images" on storage.objects;
create policy "Admins update artwork images" on storage.objects
  for update to authenticated
  using (bucket_id = 'artworks' and public.is_admin());

drop policy if exists "Admins delete artwork images" on storage.objects;
create policy "Admins delete artwork images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'artworks' and public.is_admin());
