-- Complete outfit photos used as one-look covers.
-- Each row is one full outfit image the user uploaded.

create table if not exists public.outfit_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  local_id text not null,
  image_url text,
  occasion text,
  style text,
  analysis jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, local_id)
);

create index if not exists outfit_uploads_user_id_idx
  on public.outfit_uploads (user_id);

drop trigger if exists outfit_uploads_set_updated_at on public.outfit_uploads;
create trigger outfit_uploads_set_updated_at
before update on public.outfit_uploads
for each row execute function public.set_updated_at();

alter table public.outfit_uploads enable row level security;

drop policy if exists "outfit_uploads_select_own" on public.outfit_uploads;
create policy "outfit_uploads_select_own"
  on public.outfit_uploads for select
  using (auth.uid() = user_id);

drop policy if exists "outfit_uploads_insert_own" on public.outfit_uploads;
create policy "outfit_uploads_insert_own"
  on public.outfit_uploads for insert
  with check (auth.uid() = user_id);

drop policy if exists "outfit_uploads_update_own" on public.outfit_uploads;
create policy "outfit_uploads_update_own"
  on public.outfit_uploads for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "outfit_uploads_delete_own" on public.outfit_uploads;
create policy "outfit_uploads_delete_own"
  on public.outfit_uploads for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.outfit_uploads to anon, authenticated;
grant select, insert, update, delete on table public.outfit_uploads to service_role;
