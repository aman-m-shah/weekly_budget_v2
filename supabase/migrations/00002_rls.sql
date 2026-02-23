-- RLS: all tables scoped by household. Profile gives household_id from auth.uid().

alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.income_sources enable row level security;
alter table public.recurring_bills enable row level security;
alter table public.bill_instances enable row level security;
alter table public.weekly_allocations enable row level security;
alter table public.weekly_paydowns enable row level security;
alter table public.transactions enable row level security;
alter table public.import_batches enable row level security;

-- Helper: get current user's household_id
create or replace function public.get_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.profiles where id = auth.uid()
$$;

-- Profiles: users can read/update their own profile
create policy "Users can view own profile" on public.profiles for select using (id = auth.uid());
create policy "Users can update own profile" on public.profiles for update using (id = auth.uid());
create policy "Users can insert own profile" on public.profiles for insert with check (id = auth.uid());

-- Households: members can read/update their household
create policy "Members can view household" on public.households for select using (id = public.get_household_id());
create policy "Members can update household" on public.households for update using (id = public.get_household_id());
create policy "Allow insert for new users" on public.households for insert with check (true);

-- All other tables: filter by household_id from profile
create policy "Members can manage accounts" on public.accounts for all using (household_id = public.get_household_id());
create policy "Members can manage categories" on public.categories for all using (household_id = public.get_household_id());
create policy "Members can manage income_sources" on public.income_sources for all using (household_id = public.get_household_id());
create policy "Members can manage recurring_bills" on public.recurring_bills for all using (household_id = public.get_household_id());

-- bill_instances: via bill's household
create policy "Members can manage bill_instances" on public.bill_instances for all using (
  exists (
    select 1 from public.recurring_bills b
    where b.id = bill_instances.bill_id and b.household_id = public.get_household_id()
  )
);

create policy "Members can manage weekly_allocations" on public.weekly_allocations for all using (household_id = public.get_household_id());
create policy "Members can manage weekly_paydowns" on public.weekly_paydowns for all using (household_id = public.get_household_id());
create policy "Members can manage transactions" on public.transactions for all using (household_id = public.get_household_id());
create policy "Members can manage import_batches" on public.import_batches for all using (household_id = public.get_household_id());
