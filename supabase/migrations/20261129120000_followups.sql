-- Follow-ups after launch: soft delete, abuse protection, commission slot control,
-- quote + customer tracking, and an error log.

-- ---------------------------------------------------------------- soft delete
alter table public.artworks add column if not exists deleted_at timestamptz;
create index if not exists artworks_live_idx on public.artworks (sort_order) where deleted_at is null;

drop policy if exists "Public read artworks" on public.artworks;
create policy "Public read artworks" on public.artworks for select to anon, authenticated
  using (deleted_at is null);

-- ------------------------------------------------------- commission slots
alter table public.site_settings
  add column if not exists commissions_open boolean not null default true,
  add column if not exists max_active_commissions int not null default 4,
  add column if not exists waitlist_text text not null default 'Commissions are closed for now. Get in touch and I''ll write when a slot opens.';

-- ------------------------------------------------------- abuse protection
create table if not exists public.submission_throttle (
  id bigserial primary key,
  bucket text not null,
  identifier text not null,
  created_at timestamptz not null default now()
);
create index if not exists submission_throttle_lookup_idx
  on public.submission_throttle (bucket, identifier, created_at desc);
-- No policies: only the security-definer functions below may touch this table.
alter table public.submission_throttle enable row level security;

create or replace function public.request_ip()
returns text
language plpgsql
stable
as $$
declare
  h json;
  v text;
begin
  begin
    h := current_setting('request.headers', true)::json;
  exception when others then
    return 'unknown';
  end;
  if h is null then return 'unknown'; end if;
  v := split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1);
  if v = '' then v := coalesce(h ->> 'cf-connecting-ip', ''); end if;
  if v = '' then return 'unknown'; end if;
  return trim(v);
end;
$$;

create or replace function public.throttle_hit(_bucket text, _identifier text, _max int, _window interval)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  delete from public.submission_throttle where created_at < now() - interval '2 days';
  select count(*) into n
    from public.submission_throttle
   where bucket = _bucket and identifier = _identifier and created_at > now() - _window;
  if n >= _max then
    raise exception 'Too many submissions — please try again a little later.' using errcode = 'P0001';
  end if;
  insert into public.submission_throttle (bucket, identifier) values (_bucket, _identifier);
end;
$$;
revoke all on function public.throttle_hit(text, text, int, interval) from public, anon, authenticated;

create or replace function public.guard_commission_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_open boolean;
  max_active int;
  active int;
begin
  select coalesce(commissions_open, true), coalesce(max_active_commissions, 0)
    into is_open, max_active
    from public.site_settings where id = 1;

  if not coalesce(is_open, true) then
    raise exception 'Commissions are closed right now.' using errcode = 'P0001';
  end if;

  select count(*) into active from public.commissions
   where status in ('new', 'in_discussion', 'accepted', 'in_progress');
  if coalesce(max_active, 0) > 0 and active >= max_active then
    raise exception 'All commission slots are taken right now.' using errcode = 'P0001';
  end if;

  perform public.throttle_hit('commission:ip', public.request_ip(), 4, interval '1 hour');
  perform public.throttle_hit('commission:email', lower(new.email), 1, interval '2 minutes');
  return new;
end;
$$;

drop trigger if exists guard_commission_insert on public.commissions;
create trigger guard_commission_insert before insert on public.commissions
  for each row execute function public.guard_commission_insert();

create or replace function public.guard_newsletter_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.throttle_hit('newsletter:ip', public.request_ip(), 12, interval '1 hour');
  perform public.throttle_hit('newsletter:email', lower(new.email), 1, interval '30 seconds');
  return new;
end;
$$;

drop trigger if exists guard_newsletter_insert on public.newsletter_subscribers;
create trigger guard_newsletter_insert before insert on public.newsletter_subscribers
  for each row execute function public.guard_newsletter_insert();

-- ------------------------------------------------------------- error log
create table if not exists public.error_logs (
  id bigserial primary key,
  message text not null check (char_length(message) between 1 and 2000),
  stack text check (stack is null or char_length(stack) <= 8000),
  path text check (path is null or char_length(path) <= 300),
  user_agent text check (user_agent is null or char_length(user_agent) <= 500),
  created_at timestamptz not null default now()
);
alter table public.error_logs enable row level security;
grant insert on public.error_logs to anon, authenticated;
grant select on public.error_logs to authenticated;
create policy "Anyone can report an error" on public.error_logs for insert to anon, authenticated
  with check (true);
create policy "Admins read error logs" on public.error_logs for select to authenticated
  using (public.is_admin());

create or replace function public.guard_error_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.throttle_hit('error:ip', public.request_ip(), 20, interval '10 minutes');
  return new;
end;
$$;

drop trigger if exists guard_error_insert on public.error_logs;
create trigger guard_error_insert before insert on public.error_logs
  for each row execute function public.guard_error_insert();

-- ------------------------------------------------- quote and tracking
alter table public.commissions
  add column if not exists access_token text,
  add column if not exists quoted_total text not null default '',
  add column if not exists deposit_amount text not null default '',
  add column if not exists eta text not null default '',
  add column if not exists public_note text not null default '',
  add column if not exists updated_at timestamptz not null default now();

update public.commissions
   set access_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
 where access_token is null;

alter table public.commissions alter column access_token set not null;
create unique index if not exists commissions_access_token_key on public.commissions (access_token);

create table if not exists public.commission_messages (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions(id) on delete cascade,
  sender text not null check (sender in ('customer', 'artist')),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.commission_messages enable row level security;
grant select, insert on public.commission_messages to authenticated;
grant all on public.commission_messages to service_role;
create policy "Admins manage commission messages" on public.commission_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- The tracking link is the only thing a customer holds: the function exposes just the
-- fields the customer may see, never notes, email or other rows.
create or replace function public.get_commission_by_token(_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.commissions;
begin
  if _token is null or char_length(_token) < 32 then return null; end if;
  select * into c from public.commissions where access_token = _token;
  if c.id is null then return null; end if;
  return json_build_object(
    'name', c.name,
    'inquiry_type', c.inquiry_type,
    'status', c.status,
    'message', c.message,
    'quoted_total', c.quoted_total,
    'deposit_amount', c.deposit_amount,
    'eta', c.eta,
    'public_note', c.public_note,
    'created_at', c.created_at,
    'updated_at', c.updated_at,
    'messages', coalesce((
      select json_agg(json_build_object('sender', m.sender, 'body', m.body, 'created_at', m.created_at)
                      order by m.created_at)
        from public.commission_messages m where m.commission_id = c.id
    ), '[]'::json)
  );
end;
$$;
grant execute on function public.get_commission_by_token(text) to anon, authenticated;

create or replace function public.post_commission_message(_token text, _body text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.commissions;
begin
  if _token is null or char_length(_token) < 32 then
    raise exception 'This tracking link is not valid.' using errcode = 'P0001';
  end if;
  select * into c from public.commissions where access_token = _token;
  if c.id is null then
    raise exception 'This tracking link is not valid.' using errcode = 'P0001';
  end if;
  if c.status in ('completed', 'declined') then
    raise exception 'This commission is closed.' using errcode = 'P0001';
  end if;
  if _body is null or char_length(trim(_body)) < 1 then
    raise exception 'Please write a message first.' using errcode = 'P0001';
  end if;
  perform public.throttle_hit('track:message', public.request_ip(), 20, interval '1 hour');
  insert into public.commission_messages (commission_id, sender, body)
    values (c.id, 'customer', left(trim(_body), 4000));
  update public.commissions set updated_at = now() where id = c.id;
end;
$$;
grant execute on function public.post_commission_message(text, text) to anon, authenticated;
