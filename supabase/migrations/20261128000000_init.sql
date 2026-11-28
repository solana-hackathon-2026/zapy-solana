-- Amounts are integers: EUR in cents, USDC in base units (6 decimals),
-- rates in USDC per EUR scaled by 10^8.

create table public.freelancers (
  id uuid primary key references auth.users (id) on delete cascade,
  phone text not null unique,
  display_name text,
  payout_wallet text,
  tax_wallet text,
  tax_percent smallint not null default 20 check (tax_percent between 0 and 100),
  wallet_verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (payout_wallet is distinct from tax_wallet or payout_wallet is null)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references public.freelancers (id) on delete cascade,
  name text not null,
  legal_name text,
  address text,
  vat_id text,
  country char(2) not null,
  language text not null default 'en',
  email text,
  phone text,
  website text,
  created_at timestamptz not null default now(),
  unique (id, freelancer_id)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references public.freelancers (id) on delete cascade,
  client_id uuid not null,
  number text not null,
  description text not null,
  amount_eur_cents bigint not null check (amount_eur_cents > 0),
  status text not null default 'open' check (status in ('open', 'paid', 'review', 'void')),
  due_date date,
  created_at timestamptz not null default now(),
  unique (freelancer_id, number),
  unique (id, freelancer_id),
  -- A client can only be invoiced by its owner.
  foreign key (client_id, freelancer_id) references public.clients (id, freelancer_id)
);

create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null,
  freelancer_id uuid not null,
  reference text not null unique,
  rate_e8 bigint not null check (rate_e8 > 0),
  rate_source text not null,
  amount_eur_cents bigint not null check (amount_eur_cents > 0),
  total_units bigint not null check (total_units > 0),
  main_units bigint not null check (main_units >= 0),
  tax_units bigint not null check (tax_units >= 0),
  payout_wallet text not null,
  tax_wallet text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (main_units + tax_units = total_units),
  unique (id, invoice_id, freelancer_id),
  foreign key (invoice_id, freelancer_id)
    references public.invoices (id, freelancer_id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  payment_request_id uuid not null,
  invoice_id uuid not null,
  freelancer_id uuid not null,
  signature text not null unique,
  status text not null check (status in ('confirmed', 'review')),
  review_reason text,
  main_units bigint not null check (main_units >= 0),
  tax_units bigint not null check (tax_units >= 0),
  amount_eur_cents bigint not null,
  rate_e8 bigint not null,
  paid_at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (payment_request_id, invoice_id, freelancer_id)
    references public.payment_requests (id, invoice_id, freelancer_id)
);

-- At most one confirmed payment per invoice; extra ones are stored as "review".
create unique index payments_one_confirmed on public.payments (invoice_id)
  where status = 'confirmed';

create index clients_owner on public.clients (freelancer_id);
create index invoices_owner on public.invoices (freelancer_id);
create index payment_requests_invoice on public.payment_requests (invoice_id);
create index payments_owner on public.payments (freelancer_id, paid_at);

alter table public.freelancers enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.payment_requests enable row level security;
alter table public.payments enable row level security;

create policy freelancers_read on public.freelancers for select to authenticated
  using (id = (select auth.uid()));
create policy freelancers_update on public.freelancers for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy clients_own on public.clients for all to authenticated
  using (freelancer_id = (select auth.uid())) with check (freelancer_id = (select auth.uid()));
create policy invoices_read on public.invoices for select to authenticated
  using (freelancer_id = (select auth.uid()));
create policy invoices_insert on public.invoices for insert to authenticated
  with check (freelancer_id = (select auth.uid()));
create policy payment_requests_read on public.payment_requests for select to authenticated
  using (freelancer_id = (select auth.uid()));
create policy payments_read on public.payments for select to authenticated
  using (freelancer_id = (select auth.uid()));

-- Wallets, invoice status and payments are written only by the server (service role).
revoke all on public.freelancers, public.clients, public.invoices,
  public.payment_requests, public.payments from anon, authenticated;
grant select on public.freelancers, public.invoices, public.payment_requests,
  public.payments to authenticated;
grant update (display_name, tax_percent) on public.freelancers to authenticated;
grant select, insert, update, delete on public.clients to authenticated;
grant insert (freelancer_id, client_id, number, description, amount_eur_cents, due_date)
  on public.invoices to authenticated;
grant all on public.freelancers, public.clients, public.invoices,
  public.payment_requests, public.payments to service_role;
