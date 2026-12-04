-- HYM Pro manual subscription foundation (Supabase/Postgres)
create extension if not exists pgcrypto;

create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  duration_days integer not null check (duration_days between 1 and 3660),
  price_bdt integer not null check (price_bdt >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.subscription_plans (id, name, duration_days, price_bdt, sort_order)
values ('monthly','Monthly',30,0,1),('quarterly','3 Months',90,0,2),('yearly','Yearly',365,0,3)
on conflict (id) do nothing;

create table if not exists public.hym_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  payment_method text not null check (payment_method in ('bkash','nagad')),
  sender_number text not null check (length(sender_number) between 8 and 20),
  transaction_id text not null check (length(transaction_id) between 4 and 100),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (payment_method, transaction_id)
);

create table if not exists public.hym_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id),
  payment_submission_id uuid not null unique references public.payment_submissions(id),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  created_at timestamptz not null default now(),
  check (expires_at > starts_at)
);

create index if not exists payment_submissions_user_created_idx on public.payment_submissions(user_id, created_at desc);
create index if not exists payment_submissions_status_created_idx on public.payment_submissions(status, created_at);
create index if not exists hym_subscriptions_user_expiry_idx on public.hym_subscriptions(user_id, expires_at desc);

create or replace function public.is_hym_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.hym_admins where user_id = auth.uid());
$$;

alter table public.subscription_plans enable row level security;
alter table public.hym_admins enable row level security;
alter table public.payment_submissions enable row level security;
alter table public.hym_subscriptions enable row level security;

create policy "active plans are public" on public.subscription_plans
for select using (active = true or public.is_hym_admin());
create policy "admins manage plans" on public.subscription_plans
for all using (public.is_hym_admin()) with check (public.is_hym_admin());

create policy "admins view admin list" on public.hym_admins
for select using (public.is_hym_admin());

create policy "users read own payment submissions" on public.payment_submissions
for select using (auth.uid() = user_id or public.is_hym_admin());
create policy "users submit own payment" on public.payment_submissions
for insert with check (auth.uid() = user_id and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy "admins review payments" on public.payment_submissions
for update using (public.is_hym_admin()) with check (public.is_hym_admin());

create policy "users read own subscriptions" on public.hym_subscriptions
for select using (auth.uid() = user_id or public.is_hym_admin());
create policy "admins manage subscriptions" on public.hym_subscriptions
for all using (public.is_hym_admin()) with check (public.is_hym_admin());

-- Only trusted Edge Functions using the service-role key should create active subscriptions.
revoke insert, update, delete on public.hym_subscriptions from anon, authenticated;
grant select on public.hym_subscriptions to authenticated;
grant select on public.subscription_plans to anon, authenticated;
grant select, insert on public.payment_submissions to authenticated;
grant update on public.payment_submissions to authenticated;
