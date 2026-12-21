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

alter table public.marketplace_listings add column if not exists category text;
alter table public.marketplace_listings add column if not exists photo_url text;

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  district text,
  rating int check (rating between 1 and 5),
  comment text not null,
  approved boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  contact text,
  message text not null,
  created_at timestamptz default now()
);

create table if not exists public.inquiries (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  listing_crop text,
  buyer_name text not null,
  phone text not null,
  qty_kg numeric,
  message text,
  created_at timestamptz default now()
);

create table if not exists public.demo_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  org text not null,
  phone text not null,
  email text,
  message text,
  created_at timestamptz default now()
);

alter table public.reviews enable row level security;
alter table public.feedback enable row level security;
alter table public.inquiries enable row level security;
alter table public.demo_requests enable row level security;

drop policy if exists "public read approved reviews" on public.reviews;
create policy "public read approved reviews" on public.reviews for select using (approved = true);
drop policy if exists "public insert reviews" on public.reviews;
create policy "public insert reviews" on public.reviews for insert with check (true);
drop policy if exists "public insert feedback" on public.feedback;
create policy "public insert feedback" on public.feedback for insert with check (true);
drop policy if exists "public insert inquiries" on public.inquiries;
create policy "public insert inquiries" on public.inquiries for insert with check (true);
drop policy if exists "public insert demo requests" on public.demo_requests;
create policy "public insert demo requests" on public.demo_requests for insert with check (true);

create table if not exists public.community_questions (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  district text,
  title text not null,
  body text not null,
  likes int default 0,
  created_at timestamptz default now()
);

create table if not exists public.community_answers (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  question_title text,
  name text not null,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists public.expert_requests (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  district text,
  crop text,
  problem text not null,
  created_at timestamptz default now()
);

create table if not exists public.success_stories (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  district text,
  crop text,
  story text not null,
  created_at timestamptz default now()
);

alter table public.community_questions enable row level security;
alter table public.community_answers enable row level security;
alter table public.expert_requests enable row level security;
alter table public.success_stories enable row level security;

drop policy if exists "public read questions" on public.community_questions;
create policy "public read questions" on public.community_questions for select using (true);
drop policy if exists "public insert questions" on public.community_questions;
create policy "public insert questions" on public.community_questions for insert with check (true);
drop policy if exists "public read answers" on public.community_answers;
create policy "public read answers" on public.community_answers for select using (true);
drop policy if exists "public insert answers" on public.community_answers;
create policy "public insert answers" on public.community_answers for insert with check (true);
drop policy if exists "public insert expert requests" on public.expert_requests;
create policy "public insert expert requests" on public.expert_requests for insert with check (true);
drop policy if exists "public read stories" on public.success_stories;
create policy "public read stories" on public.success_stories for select using (true);
drop policy if exists "public insert stories" on public.success_stories;
create policy "public insert stories" on public.success_stories for insert with check (true);
