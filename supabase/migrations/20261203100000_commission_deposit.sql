-- Deposit step: the customer sends the bKash/Nagad transaction reference (and an
-- optional proof note) from their tracking page, and the studio confirms it in
-- /admin before the commission moves to "in progress".
--
-- The reference is never selected by anonymous visitors directly: it is written and
-- read only through the security-definer functions below, which require the 64-
-- character tracking token, the same credential used for messages.

alter table public.commissions
  add column if not exists deposit_method text not null default ''
    check (deposit_method in ('', 'bkash', 'nagad')),
  add column if not exists deposit_reference text not null default ''
    check (char_length(deposit_reference) between 0 and 60),
  add column if not exists deposit_proof text not null default ''
    check (char_length(deposit_proof) <= 500),
  add column if not exists deposit_submitted_at timestamptz,
  add column if not exists deposit_confirmed_at timestamptz,
  add column if not exists deposit_rejected_at timestamptz;

-- A submitted deposit waits in its own status, so the admin inbox can show
-- "deposit to check" separately from "accepted, still waiting for the deposit".
alter table public.commissions drop constraint if exists commissions_status_check;
alter table public.commissions
  add constraint commissions_status_check
  check (status in ('new', 'in_discussion', 'accepted', 'deposit_review', 'in_progress', 'completed', 'declined'));

-- ------------------------------------------------------- tracking page payload
-- Replaced (not widened in place) because Postgres cannot change a function's
-- return type; the signature stays `(text) returns json`.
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
    'deposit_method', c.deposit_method,
    'deposit_reference', c.deposit_reference,
    'deposit_proof', c.deposit_proof,
    'deposit_submitted_at', c.deposit_submitted_at,
    'deposit_confirmed_at', c.deposit_confirmed_at,
    'deposit_rejected_at', c.deposit_rejected_at,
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

-- --------------------------------------------------------------- submit deposit
-- Returns the customer's name and email so the server function can send the
-- receipt. That is safe: the caller already holds this row's tracking token.
create or replace function public.submit_commission_deposit(
  _token text,
  _method text,
  _reference text,
  _proof text
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.commissions;
  v_method text := lower(trim(coalesce(_method, '')));
  v_reference text := trim(coalesce(_reference, ''));
  v_proof text := trim(coalesce(_proof, ''));
begin
  if _token is null or char_length(_token) < 32 then
    raise exception 'This tracking link is not valid.' using errcode = 'P0001';
  end if;
  select * into c from public.commissions where access_token = _token;
  if c.id is null then
    raise exception 'This tracking link is not valid.' using errcode = 'P0001';
  end if;
  if c.status not in ('accepted', 'deposit_review') then
    raise exception 'This commission is not waiting for a deposit.' using errcode = 'P0001';
  end if;
  if v_method not in ('bkash', 'nagad') then
    raise exception 'Please choose bKash or Nagad.' using errcode = 'P0001';
  end if;
  if char_length(v_reference) < 4 then
    raise exception 'Please add the transaction ID from your payment message.' using errcode = 'P0001';
  end if;
  if char_length(v_proof) > 500 then
    raise exception 'Please keep the proof note under 500 characters.' using errcode = 'P0001';
  end if;

  perform public.throttle_hit('track:deposit', public.request_ip(), 8, interval '1 hour');

  update public.commissions
     set deposit_method = v_method,
         deposit_reference = left(v_reference, 60),
         deposit_proof = left(v_proof, 500),
         deposit_submitted_at = now(),
         deposit_confirmed_at = null,
         deposit_rejected_at = null,
         status = 'deposit_review',
         updated_at = now()
   where id = c.id;

  return json_build_object(
    'status', 'deposit_review',
    'name', c.name,
    'email', c.email
  );
end;
$$;
grant execute on function public.submit_commission_deposit(text, text, text, text) to anon, authenticated;
