-- Admin activity log: who changed what in the studio CMS.
--
-- Written by a trigger rather than by the browser, so every admin write is recorded no
-- matter which screen (or tool) issued it. Anonymous and customer traffic is skipped:
-- rows are only logged when the caller is a signed-in admin.

create table if not exists public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid,
  actor_email text,
  action text not null check (action in ('insert', 'update', 'delete')),
  entity text not null,
  entity_id text,
  -- For an update: {"column": {"from": ..., "to": ...}}. For insert/delete: the row.
  changed jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_recent_idx
  on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
grant select on public.admin_audit_log to authenticated;
-- No insert/update/delete policies and no grants: only the security-definer trigger below
-- writes here, so the log cannot be forged or edited from a client. Append-only by design.

drop policy if exists "Admins read the audit log" on public.admin_audit_log;
create policy "Admins read the audit log" on public.admin_audit_log for select to authenticated
  using (public.is_admin());

create or replace function public.log_admin_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  actor_email text;
  changed jsonb := '{}'::jsonb;
  old_row jsonb;
  new_row jsonb;
  k text;
  v jsonb;
  entity_id text;
begin
  if actor is null or not public.is_admin() then
    if TG_OP = 'DELETE' then return old; end if;
    return new;
  end if;

  begin
    actor_email := nullif(auth.jwt() ->> 'email', '');
  exception when others then
    actor_email := null;
  end;

  if TG_OP = 'DELETE' then
    entity_id := old.id::text;
  else
    entity_id := new.id::text;
  end if;

  if TG_OP = 'UPDATE' then
    -- `updated_at` changes on every save and would drown the real edit.
    old_row := to_jsonb(old) - 'updated_at';
    new_row := to_jsonb(new) - 'updated_at';
    for k in select jsonb_object_keys(new_row) loop
      -- The tracking token is a bearer credential: never copy it into the log.
      if k = 'access_token' then continue; end if;
      if (old_row -> k) is distinct from (new_row -> k) then
        changed := changed || jsonb_build_object(
          k,
          jsonb_build_object('from', old_row -> k, 'to', new_row -> k)
        );
      end if;
    end loop;
    if changed = '{}'::jsonb then
      return new; -- a no-op save is not an event
    end if;
  elsif TG_OP = 'INSERT' then
    changed := to_jsonb(new) - 'access_token';
  else
    changed := to_jsonb(old) - 'access_token';
  end if;

  -- Keep long paragraphs out of the log; the full text stays on the row itself.
  for k in select jsonb_object_keys(changed) loop
    v := changed -> k;
    if jsonb_typeof(v) = 'string' and length(v #>> '{}') > 300 then
      changed := changed || jsonb_build_object(k, left(v #>> '{}', 300) || '…');
    end if;
  end loop;

  insert into public.admin_audit_log (actor_id, actor_email, action, entity, entity_id, changed)
  values (actor, actor_email, lower(TG_OP), TG_TABLE_NAME, entity_id, changed);

  if TG_OP = 'DELETE' then return old; end if;
  return new;
end;
$$;

do $do$
declare
  t text;
begin
  foreach t in array array[
    'artworks',
    'artwork_images',
    'commissions',
    'commission_messages',
    'site_settings',
    'testimonials',
    'newsletter_subscribers',
    'user_roles'
  ] loop
    execute format('drop trigger if exists admin_audit_%s on public.%I', t, t);
    execute format(
      'create trigger admin_audit_%s after insert or update or delete on public.%I
         for each row execute function public.log_admin_change()',
      t, t
    );
  end loop;
end;
$do$;

-- Admins read the log through RLS; the page filters with this index.
comment on table public.admin_audit_log is
  'Append-only record of admin changes, written by public.log_admin_change().';
