-- SMS login attempts: the link between a browser, a phone number and a Vonage request, and
-- the send limits. Only the server (service role) can use any of it.
-- phone_hash and ip_hash are keyed hashes. The phone itself is kept only while a code is
-- pending: it is cleared when the attempt ends, or at the next request after it expires.

create table public.login_attempts (
  id uuid primary key default gen_random_uuid(),
  phone_hash text not null,
  ip_hash text not null,
  phone text,
  mode text not null check (mode in ('live', 'simulated')),
  request_id text,
  status text not null default 'sending'
    check (status in ('sending', 'sent', 'verified', 'failed', 'cancelled')),
  checks smallint not null default 0 check (checks between 0 and 3),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index login_attempts_phone on public.login_attempts (mode, phone_hash, created_at desc);
create index login_attempts_ip on public.login_attempts (mode, ip_hash, created_at desc);
create index login_attempts_recent on public.login_attempts (mode, created_at desc);

alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;
grant all on public.login_attempts to service_role;

-- Records an attempt if every limit allows it, in one locked step so that parallel requests
-- cannot slip past. Limits are counted per mode, so local tests never block real sign-ins.
--   same phone: one per 60 seconds, 3 per hour, 5 per day
--   same IP:    10 per hour
--   everyone:   30 per day, to protect the SMS balance
create function public.create_login_attempt(
  p_phone_hash text,
  p_ip_hash text,
  p_phone text,
  p_mode text
) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_blocked_until timestamptz;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('public.login_attempts'));
  v_now := clock_timestamp();

  update public.login_attempts set phone = null
    where phone is not null and expires_at <= v_now;
  delete from public.login_attempts where created_at < v_now - interval '2 days';

  -- A limit of N is reached while the Nth newest attempt is still inside its window.
  select max(until) into v_blocked_until from (
    (select created_at + interval '60 seconds' as until from public.login_attempts
      where mode = p_mode and phone_hash = p_phone_hash
      order by created_at desc limit 1)
    union all
    (select created_at + interval '1 hour' from public.login_attempts
      where mode = p_mode and phone_hash = p_phone_hash
      order by created_at desc offset 2 limit 1)
    union all
    (select created_at + interval '1 day' from public.login_attempts
      where mode = p_mode and phone_hash = p_phone_hash
      order by created_at desc offset 4 limit 1)
    union all
    (select created_at + interval '1 hour' from public.login_attempts
      where mode = p_mode and ip_hash = p_ip_hash
      order by created_at desc offset 9 limit 1)
    union all
    (select created_at + interval '1 day' from public.login_attempts
      where mode = p_mode
      order by created_at desc offset 29 limit 1)
  ) as limits;

  if v_blocked_until > v_now then
    return jsonb_build_object(
      'allowed', false,
      'retry_after', ceil(extract(epoch from v_blocked_until - v_now))::int
    );
  end if;

  insert into public.login_attempts (phone_hash, ip_hash, phone, mode, created_at, expires_at)
    values (p_phone_hash, p_ip_hash, p_phone, p_mode, v_now, v_now + interval '5 minutes')
    returning id into v_id;

  return jsonb_build_object('allowed', true, 'id', v_id);
end;
$$;

-- Spends one of the three code checks of a pending attempt before the code is compared.
create function public.claim_login_check(p_id uuid, p_mode text) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_attempt public.login_attempts;
begin
  update public.login_attempts set checks = checks + 1
    where id = p_id and mode = p_mode and status = 'sent'
      and expires_at > now() and checks < 3
    returning * into v_attempt;

  if found then
    return jsonb_build_object(
      'state', 'ok',
      'phone', v_attempt.phone,
      'request_id', v_attempt.request_id,
      'checks_left', 3 - v_attempt.checks
    );
  end if;

  if exists (
    select 1 from public.login_attempts
    where id = p_id and mode = p_mode and status = 'sent'
      and expires_at > now() and checks >= 3
  ) then
    return jsonb_build_object('state', 'exhausted');
  end if;

  return jsonb_build_object('state', 'expired');
end;
$$;

revoke execute on function public.create_login_attempt(text, text, text, text)
  from public, anon, authenticated;
revoke execute on function public.claim_login_check(uuid, text)
  from public, anon, authenticated;
grant execute on function public.create_login_attempt(text, text, text, text) to service_role;
grant execute on function public.claim_login_check(uuid, text) to service_role;
