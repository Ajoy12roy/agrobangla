create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  village text,
  district text,
  phone text,
  created_at timestamptz default now()
);

create table if not exists public.plots (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  crop text,
  area_shotangsho numeric,
  district text,
  season text,
  n numeric, p numeric, k numeric, ph numeric,
  created_at timestamptz default now()
);

create table if not exists public.predictions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  inputs jsonb,
  top_crop text,
  confidence numeric,
  created_at timestamptz default now()
);

create table if not exists public.field_reports (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  crop text,
  district text,
  season text,
  n numeric, p numeric, k numeric, ph numeric,
  result text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.plots enable row level security;
alter table public.predictions enable row level security;
alter table public.field_reports enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own plots" on public.plots;
create policy "own plots" on public.plots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own predictions" on public.predictions;
create policy "own predictions" on public.predictions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "insert field reports" on public.field_reports;
create policy "insert field reports" on public.field_reports for insert with check (auth.uid() = user_id);
drop policy if exists "read own field reports" on public.field_reports;
create policy "read own field reports" on public.field_reports for select using (auth.uid() = user_id);

create table if not exists public.marketplace_listings (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  crop text not null,
  quantity_kg numeric,
  price_per_kg numeric,
  district text,
  phone text,
  seller_name text,
  created_at timestamptz default now()
);

create table if not exists public.price_alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  crop text not null,
  alert_above_per_kg numeric,
  created_at timestamptz default now()
);

create table if not exists public.reminders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_date date,
  done boolean default false,
  created_at timestamptz default now()
);

alter table public.marketplace_listings enable row level security;
alter table public.price_alerts enable row level security;
alter table public.reminders enable row level security;

drop policy if exists "public read listings" on public.marketplace_listings;
create policy "public read listings" on public.marketplace_listings for select using (true);
drop policy if exists "own listings write" on public.marketplace_listings;
create policy "own listings write" on public.marketplace_listings for insert with check (auth.uid() = user_id);
drop policy if exists "own listings modify" on public.marketplace_listings;
create policy "own listings modify" on public.marketplace_listings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own listings delete" on public.marketplace_listings;
create policy "own listings delete" on public.marketplace_listings for delete using (auth.uid() = user_id);
drop policy if exists "own price alerts" on public.price_alerts;
create policy "own price alerts" on public.price_alerts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own reminders" on public.reminders;
create policy "own reminders" on public.reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
