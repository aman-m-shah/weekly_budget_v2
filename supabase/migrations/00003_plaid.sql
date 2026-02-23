-- Plaid: link external accounts to our accounts and sync transactions
create table public.plaid_connections (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  plaid_item_id text not null,
  plaid_account_id text not null,
  plaid_access_token text not null,
  cursor text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(account_id)
);

create index plaid_connections_account_id on public.plaid_connections(account_id);
create index plaid_connections_item_id on public.plaid_connections(plaid_item_id);

-- Dedupe Plaid transactions
alter table public.transactions
  add column if not exists plaid_transaction_id text;

create unique index transactions_plaid_transaction_id on public.transactions(plaid_transaction_id)
  where plaid_transaction_id is not null;

alter table public.plaid_connections enable row level security;

create policy "Members can manage plaid_connections" on public.plaid_connections for all using (
  exists (
    select 1 from public.accounts a
    where a.id = plaid_connections.account_id and a.household_id = public.get_household_id()
  )
);
