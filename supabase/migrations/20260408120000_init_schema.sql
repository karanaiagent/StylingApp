-- StyleMuse Phase 3 — core schema + RLS
-- Apply in Supabase Dashboard → SQL Editor → Run
-- Safe to re-run: uses IF NOT EXISTS / DROP POLICY IF EXISTS patterns where needed.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  avatar_url text,
  city text,
  lat double precision,
  lng double precision,
  plan text not null default 'basic' check (plan in ('basic', 'pro')),
  streak_days integer not null default 0,
  onboarding_step text not null default 'skin_intro',
  timezone text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- style_profile
-- ---------------------------------------------------------------------------
create table if not exists public.style_profile (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  skin_tone text,
  undertone text,
  season_palette text,
  best_colors jsonb not null default '[]'::jsonb,
  avoid_colors jsonb not null default '[]'::jsonb,
  best_metal text,
  body_shape text,
  dress_code text,
  style_vibes text[] not null default '{}',
  stone_matches text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists style_profile_set_updated_at on public.style_profile;
create trigger style_profile_set_updated_at
before update on public.style_profile
for each row execute function public.set_updated_at();

alter table public.style_profile enable row level security;

drop policy if exists "style_profile_select_own" on public.style_profile;
create policy "style_profile_select_own"
  on public.style_profile for select
  using (auth.uid() = user_id);

drop policy if exists "style_profile_insert_own" on public.style_profile;
create policy "style_profile_insert_own"
  on public.style_profile for insert
  with check (auth.uid() = user_id);

drop policy if exists "style_profile_update_own" on public.style_profile;
create policy "style_profile_update_own"
  on public.style_profile for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "style_profile_delete_own" on public.style_profile;
create policy "style_profile_delete_own"
  on public.style_profile for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- wardrobe_items
-- ---------------------------------------------------------------------------
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_url text,
  cutout_url text,
  category text not null check (
    category in ('top', 'bottom', 'dress', 'activewear', 'outerwear', 'bag', 'shoes', 'jewellery')
  ),
  subcategory text,
  label text,
  colors text[] not null default '{}',
  material text,
  pattern text,
  occasion text[] not null default '{}',
  season text[] not null default '{}',
  source text not null default 'upload' check (source in ('upload', 'manual', 'purchase')),
  worn_count integer not null default 0,
  last_worn_at timestamptz,
  added_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists wardrobe_items_user_id_idx on public.wardrobe_items (user_id);
create index if not exists wardrobe_items_user_active_idx
  on public.wardrobe_items (user_id)
  where deleted_at is null;

drop trigger if exists wardrobe_items_set_updated_at on public.wardrobe_items;
create trigger wardrobe_items_set_updated_at
before update on public.wardrobe_items
for each row execute function public.set_updated_at();

alter table public.wardrobe_items enable row level security;

drop policy if exists "wardrobe_items_select_own" on public.wardrobe_items;
create policy "wardrobe_items_select_own"
  on public.wardrobe_items for select
  using (auth.uid() = user_id);

drop policy if exists "wardrobe_items_insert_own" on public.wardrobe_items;
create policy "wardrobe_items_insert_own"
  on public.wardrobe_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_items_update_own" on public.wardrobe_items;
create policy "wardrobe_items_update_own"
  on public.wardrobe_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_items_delete_own" on public.wardrobe_items;
create policy "wardrobe_items_delete_own"
  on public.wardrobe_items for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- looks
-- ---------------------------------------------------------------------------
create table if not exists public.looks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default '',
  occasion text,
  item_ids uuid[] not null default '{}',
  cover_url text,
  reason text,
  weather_snapshot jsonb,
  source text not null default 'remix'
    check (source in ('daily', 'alternate', 'occasion', 'remix', 'journal')),
  status text not null default 'suggested'
    check (status in ('suggested', 'worn', 'saved')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists looks_user_id_idx on public.looks (user_id);

drop trigger if exists looks_set_updated_at on public.looks;
create trigger looks_set_updated_at
before update on public.looks
for each row execute function public.set_updated_at();

alter table public.looks enable row level security;

drop policy if exists "looks_select_own" on public.looks;
create policy "looks_select_own"
  on public.looks for select
  using (auth.uid() = user_id);

drop policy if exists "looks_insert_own" on public.looks;
create policy "looks_insert_own"
  on public.looks for insert
  with check (auth.uid() = user_id);

drop policy if exists "looks_update_own" on public.looks;
create policy "looks_update_own"
  on public.looks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "looks_delete_own" on public.looks;
create policy "looks_delete_own"
  on public.looks for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- outfit_logs (journal)
-- ---------------------------------------------------------------------------
create table if not exists public.outfit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  log_date date not null,
  photo_url text,
  detected_item_ids uuid[] not null default '{}',
  ai_summary text,
  suggested_look_id uuid references public.looks (id) on delete set null,
  matched boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, log_date)
);

create index if not exists outfit_logs_user_id_idx on public.outfit_logs (user_id);

drop trigger if exists outfit_logs_set_updated_at on public.outfit_logs;
create trigger outfit_logs_set_updated_at
before update on public.outfit_logs
for each row execute function public.set_updated_at();

alter table public.outfit_logs enable row level security;

drop policy if exists "outfit_logs_select_own" on public.outfit_logs;
create policy "outfit_logs_select_own"
  on public.outfit_logs for select
  using (auth.uid() = user_id);

drop policy if exists "outfit_logs_insert_own" on public.outfit_logs;
create policy "outfit_logs_insert_own"
  on public.outfit_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "outfit_logs_update_own" on public.outfit_logs;
create policy "outfit_logs_update_own"
  on public.outfit_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "outfit_logs_delete_own" on public.outfit_logs;
create policy "outfit_logs_delete_own"
  on public.outfit_logs for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- saved_looks
-- ---------------------------------------------------------------------------
create table if not exists public.saved_looks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  look_id uuid not null references public.looks (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, look_id)
);

alter table public.saved_looks enable row level security;

drop policy if exists "saved_looks_select_own" on public.saved_looks;
create policy "saved_looks_select_own"
  on public.saved_looks for select
  using (auth.uid() = user_id);

drop policy if exists "saved_looks_insert_own" on public.saved_looks;
create policy "saved_looks_insert_own"
  on public.saved_looks for insert
  with check (auth.uid() = user_id);

drop policy if exists "saved_looks_delete_own" on public.saved_looks;
create policy "saved_looks_delete_own"
  on public.saved_looks for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- wardrobe_gaps
-- ---------------------------------------------------------------------------
create table if not exists public.wardrobe_gaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_name text not null,
  color_hex text,
  unlocks_count integer not null default 0,
  reasons text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'wishlisted', 'purchased', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists wardrobe_gaps_user_id_idx on public.wardrobe_gaps (user_id);

drop trigger if exists wardrobe_gaps_set_updated_at on public.wardrobe_gaps;
create trigger wardrobe_gaps_set_updated_at
before update on public.wardrobe_gaps
for each row execute function public.set_updated_at();

alter table public.wardrobe_gaps enable row level security;

drop policy if exists "wardrobe_gaps_select_own" on public.wardrobe_gaps;
create policy "wardrobe_gaps_select_own"
  on public.wardrobe_gaps for select
  using (auth.uid() = user_id);

drop policy if exists "wardrobe_gaps_insert_own" on public.wardrobe_gaps;
create policy "wardrobe_gaps_insert_own"
  on public.wardrobe_gaps for insert
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_gaps_update_own" on public.wardrobe_gaps;
create policy "wardrobe_gaps_update_own"
  on public.wardrobe_gaps for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "wardrobe_gaps_delete_own" on public.wardrobe_gaps;
create policy "wardrobe_gaps_delete_own"
  on public.wardrobe_gaps for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- wishlist
-- ---------------------------------------------------------------------------
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  gap_id uuid references public.wardrobe_gaps (id) on delete set null,
  title text not null default '',
  brand text,
  price numeric,
  currency text not null default 'INR',
  size text,
  color text,
  url text,
  image_url text,
  tags text[] not null default '{}',
  purchased boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists wishlist_user_id_idx on public.wishlist (user_id);

drop trigger if exists wishlist_set_updated_at on public.wishlist;
create trigger wishlist_set_updated_at
before update on public.wishlist
for each row execute function public.set_updated_at();

alter table public.wishlist enable row level security;

drop policy if exists "wishlist_select_own" on public.wishlist;
create policy "wishlist_select_own"
  on public.wishlist for select
  using (auth.uid() = user_id);

drop policy if exists "wishlist_insert_own" on public.wishlist;
create policy "wishlist_insert_own"
  on public.wishlist for insert
  with check (auth.uid() = user_id);

drop policy if exists "wishlist_update_own" on public.wishlist;
create policy "wishlist_update_own"
  on public.wishlist for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "wishlist_delete_own" on public.wishlist;
create policy "wishlist_delete_own"
  on public.wishlist for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('look', 'shopping', 'insight', 'streak', 'recap')),
  title text not null,
  body text not null default '',
  route text,
  read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists notifications_user_id_idx on public.notifications (user_id);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "notifications_insert_own" on public.notifications;
create policy "notifications_insert_own"
  on public.notifications for insert
  with check (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- notification_prefs
-- ---------------------------------------------------------------------------
create table if not exists public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  daily_look_time text not null default '07:00',
  daily_look boolean not null default true,
  weather boolean not null default true,
  new_item boolean not null default true,
  gaps boolean not null default true,
  streak boolean not null default false,
  price_drop boolean not null default true,
  wishlist boolean not null default true,
  smart_buy boolean not null default false,
  features boolean not null default true,
  weekly_recap boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists notification_prefs_set_updated_at on public.notification_prefs;
create trigger notification_prefs_set_updated_at
before update on public.notification_prefs
for each row execute function public.set_updated_at();

alter table public.notification_prefs enable row level security;

drop policy if exists "notification_prefs_select_own" on public.notification_prefs;
create policy "notification_prefs_select_own"
  on public.notification_prefs for select
  using (auth.uid() = user_id);

drop policy if exists "notification_prefs_insert_own" on public.notification_prefs;
create policy "notification_prefs_insert_own"
  on public.notification_prefs for insert
  with check (auth.uid() = user_id);

drop policy if exists "notification_prefs_update_own" on public.notification_prefs;
create policy "notification_prefs_update_own"
  on public.notification_prefs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- weekly_reports
-- ---------------------------------------------------------------------------
create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null,
  looks_created integer not null default 0,
  items_added integer not null default 0,
  wear_match_pct numeric,
  top_colors text[] not null default '{}',
  most_worn jsonb not null default '[]'::jsonb,
  unused_items jsonb not null default '[]'::jsonb,
  insights text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, week_start)
);

create index if not exists weekly_reports_user_id_idx on public.weekly_reports (user_id);

alter table public.weekly_reports enable row level security;

drop policy if exists "weekly_reports_select_own" on public.weekly_reports;
create policy "weekly_reports_select_own"
  on public.weekly_reports for select
  using (auth.uid() = user_id);

drop policy if exists "weekly_reports_insert_own" on public.weekly_reports;
create policy "weekly_reports_insert_own"
  on public.weekly_reports for insert
  with check (auth.uid() = user_id);

drop policy if exists "weekly_reports_update_own" on public.weekly_reports;
create policy "weekly_reports_update_own"
  on public.weekly_reports for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- usage_counters
-- ---------------------------------------------------------------------------
create table if not exists public.usage_counters (
  user_id uuid not null references public.profiles (id) on delete cascade,
  usage_date date not null,
  suggestions_used integer not null default 0,
  primary key (user_id, usage_date)
);

alter table public.usage_counters enable row level security;

drop policy if exists "usage_counters_select_own" on public.usage_counters;
create policy "usage_counters_select_own"
  on public.usage_counters for select
  using (auth.uid() = user_id);

drop policy if exists "usage_counters_insert_own" on public.usage_counters;
create policy "usage_counters_insert_own"
  on public.usage_counters for insert
  with check (auth.uid() = user_id);

drop policy if exists "usage_counters_update_own" on public.usage_counters;
create policy "usage_counters_update_own"
  on public.usage_counters for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- push_tokens
-- ---------------------------------------------------------------------------
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null,
  platform text check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, token)
);

create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

drop policy if exists "push_tokens_select_own" on public.push_tokens;
create policy "push_tokens_select_own"
  on public.push_tokens for select
  using (auth.uid() = user_id);

drop policy if exists "push_tokens_insert_own" on public.push_tokens;
create policy "push_tokens_insert_own"
  on public.push_tokens for insert
  with check (auth.uid() = user_id);

drop policy if exists "push_tokens_update_own" on public.push_tokens;
create policy "push_tokens_update_own"
  on public.push_tokens for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "push_tokens_delete_own" on public.push_tokens;
create policy "push_tokens_delete_own"
  on public.push_tokens for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- New auth user → profiles + notification_prefs
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, onboarding_step)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.email, ''),
    'skin_intro'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        updated_at = timezone('utc', now());

  insert into public.notification_prefs (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
