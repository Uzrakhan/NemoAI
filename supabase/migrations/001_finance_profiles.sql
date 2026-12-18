create table if not exists public.finance_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint finance_profiles_data_object check (jsonb_typeof(data) = 'object')
);

alter table public.finance_profiles enable row level security;

create policy "Read own finance profile" on public.finance_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own finance profile" on public.finance_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own finance profile" on public.finance_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Delete own finance profile" on public.finance_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.finance_profiles to authenticated;
revoke all on public.finance_profiles from anon;
