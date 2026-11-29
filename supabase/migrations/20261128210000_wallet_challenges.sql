-- Wallet linking: a freelancer proves control of a wallet by signing a message that can be
-- used once and expires. Only the server (service role) can use any of it.

create table public.wallet_challenges (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references public.freelancers (id) on delete cascade,
  purpose text not null check (purpose in ('payout', 'tax')),
  wallet text not null,
  -- The exact text to sign.
  message text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index wallet_challenges_owner on public.wallet_challenges (freelancer_id, purpose);

alter table public.wallet_challenges enable row level security;
revoke all on public.wallet_challenges from anon, authenticated;
grant all on public.wallet_challenges to service_role;

-- Saves the wallet of a challenge whose signature the server has already verified. Using the
-- challenge and saving the wallet happen in one step, so a challenge cannot be used twice.
create function public.link_wallet(p_challenge uuid, p_freelancer uuid) returns text
language plpgsql
set search_path = ''
as $$
declare
  v_challenge public.wallet_challenges;
  v_owner public.freelancers;
begin
  -- Locks the account first, so two links cannot both pass the "different wallets" check.
  select * into v_owner from public.freelancers where id = p_freelancer for update;
  if not found then
    return 'expired';
  end if;

  update public.wallet_challenges set used_at = clock_timestamp()
    where id = p_challenge and freelancer_id = p_freelancer
      and used_at is null and expires_at > clock_timestamp()
    returning * into v_challenge;
  if not found then
    return 'expired';
  end if;

  -- The parentheses matter: without them the first "then" would end the "if" condition.
  if v_challenge.wallet = (case v_challenge.purpose
    when 'payout' then v_owner.tax_wallet
    else v_owner.payout_wallet
  end) then
    return 'same_wallet';
  end if;

  update public.freelancers set
    payout_wallet = case when v_challenge.purpose = 'payout' then v_challenge.wallet else payout_wallet end,
    tax_wallet = case when v_challenge.purpose = 'tax' then v_challenge.wallet else tax_wallet end
    where id = p_freelancer
    returning * into v_owner;

  -- Set once both wallets are linked; every stored wallet was verified by signature.
  if v_owner.payout_wallet is not null and v_owner.tax_wallet is not null then
    update public.freelancers set wallet_verified_at = clock_timestamp() where id = p_freelancer;
  end if;

  return 'linked';
end;
$$;

revoke execute on function public.link_wallet(uuid, uuid) from public, anon, authenticated;
grant execute on function public.link_wallet(uuid, uuid) to service_role;
