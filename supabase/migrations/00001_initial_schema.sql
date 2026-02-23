-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Households: one per family, all data scoped here
create table public.households (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  invite_code text unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- User profiles: linked to Supabase Auth and household
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  household_id uuid references public.households(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Accounts: cash (checking/savings) or credit (cards/LOC)
create type account_type as enum ('cash', 'credit');

create table public.accounts (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  type account_type not null,
  current_balance numeric not null default 0,
  -- credit-only fields (null for cash)
  credit_limit numeric,
  min_payment numeric,
  min_payment_due_day int check (min_payment_due_day between 1 and 31),
  target_extra_paydown numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index accounts_household_id on public.accounts(household_id);

-- Categories: spending categories with optional monthly budget
create table public.categories (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  monthly_budget_amount numeric not null default 0,
  is_discretionary boolean not null default true,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index categories_household_id on public.categories(household_id);

-- Income sources: when money comes in
create type income_frequency as enum ('weekly', 'biweekly', 'semimonthly', 'monthly');

create table public.income_sources (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  amount numeric not null,
  frequency income_frequency not null,
  next_date date not null,
  account_id uuid not null references public.accounts(id) on delete restrict,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint income_account_must_be_cash check (
    (select type from public.accounts where id = account_id) = 'cash'
  )
);

create index income_sources_household_id on public.income_sources(household_id);

-- Recurring bills: fixed obligations with due dates
create table public.recurring_bills (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  amount numeric not null,
  due_day int check (due_day between 1 and 31),
  paid_from_account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  is_auto_pay boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index recurring_bills_household_id on public.recurring_bills(household_id);

-- Bill instances: one per occurrence (for tracking paid/unpaid)
create type bill_instance_status as enum ('upcoming', 'paid', 'overdue');

create table public.bill_instances (
  id uuid primary key default uuid_generate_v4(),
  bill_id uuid not null references public.recurring_bills(id) on delete cascade,
  due_date date not null,
  amount numeric not null,
  status bill_instance_status not null default 'upcoming',
  paid_date date,
  transaction_id uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index bill_instances_bill_id on public.bill_instances(bill_id);
create index bill_instances_due_date on public.bill_instances(due_date);

-- Weekly allocations: planned_cash + planned_credit per category per week
create table public.weekly_allocations (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  week_start date not null,
  planned_cash numeric not null default 0,
  planned_credit numeric not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(household_id, category_id, week_start)
);

create index weekly_allocations_household_week on public.weekly_allocations(household_id, week_start);

-- Extra paydown per week (which credit account, how much extra beyond minimum)
create table public.weekly_paydowns (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  week_start date not null,
  extra_amount numeric not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(household_id, account_id, week_start),
  constraint paydown_account_must_be_credit check (
    (select type from public.accounts where id = account_id) = 'credit'
  )
);

create index weekly_paydowns_household_week on public.weekly_paydowns(household_id, week_start);

-- Transaction types
create type transaction_type as enum ('expense', 'payment', 'income');
create type transaction_source as enum ('manual', 'csv', 'plaid');

create table public.import_batches (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  filename text,
  status text not null default 'pending' check (status in ('pending', 'reviewed')),
  uploaded_at timestamptz default now()
);

create table public.transactions (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric not null,
  date date not null,
  memo text,
  type transaction_type not null default 'expense',
  source transaction_source not null default 'manual',
  bill_instance_id uuid references public.bill_instances(id) on delete set null,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  -- For payment type: link to the credit account being paid (account_id is the cash account)
  payment_to_account_id uuid references public.accounts(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index transactions_household_id on public.transactions(household_id);
create index transactions_account_id on public.transactions(account_id);
create index transactions_date on public.transactions(date);
create index transactions_household_date on public.transactions(household_id, date);

-- Add transaction_id FK to bill_instances (after transactions exists)
alter table public.bill_instances
  add constraint bill_instances_transaction_id_fkey
  foreign key (transaction_id) references public.transactions(id) on delete set null;
