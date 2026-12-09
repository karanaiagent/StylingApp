-- StyleMuse Phase 4 — Storage buckets + folder RLS
--
-- IMPORTANT: Some Supabase SQL Editor modes allow ONLY ONE statement per Run.
-- Run each numbered step separately (copy one step → Run → next step).
--
-- Path convention: <bucket>/<auth.uid()>/...
-- Buckets are private; clients use signed URLs to display images.

-- =============================================================================
-- STEP 1 — create buckets (run alone)
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 5242880, cast('{image/jpeg,image/png,image/webp,image/heic,image/heif}' as text array)),
  ('faces', 'faces', false, 10485760, cast('{image/jpeg,image/png,image/webp,image/heic,image/heif}' as text array)),
  ('outfits', 'outfits', false, 15728640, cast('{image/jpeg,image/png,image/webp,image/heic,image/heif}' as text array)),
  ('items', 'items', false, 10485760, cast('{image/jpeg,image/png,image/webp,image/heic,image/heif}' as text array))
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- =============================================================================
-- STEP 2 — select policy (run alone)
-- =============================================================================
drop policy if exists "stylemuse_storage_select_own" on storage.objects;

-- =============================================================================
-- STEP 3 — select policy create (run alone)
-- =============================================================================
create policy "stylemuse_storage_select_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id in ('avatars', 'faces', 'outfits', 'items')
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

-- =============================================================================
-- STEP 4 — insert drop (run alone)
-- =============================================================================
drop policy if exists "stylemuse_storage_insert_own" on storage.objects;

-- =============================================================================
-- STEP 5 — insert create (run alone)
-- =============================================================================
create policy "stylemuse_storage_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'faces', 'outfits', 'items')
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

-- =============================================================================
-- STEP 6 — update drop (run alone)
-- =============================================================================
drop policy if exists "stylemuse_storage_update_own" on storage.objects;

-- =============================================================================
-- STEP 7 — update create (run alone)
-- =============================================================================
create policy "stylemuse_storage_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('avatars', 'faces', 'outfits', 'items')
    and split_part(name, '/', 1) = (select auth.uid()::text)
  )
  with check (
    bucket_id in ('avatars', 'faces', 'outfits', 'items')
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );

-- =============================================================================
-- STEP 8 — delete drop (run alone)
-- =============================================================================
drop policy if exists "stylemuse_storage_delete_own" on storage.objects;

-- =============================================================================
-- STEP 9 — delete create (run alone)
-- =============================================================================
create policy "stylemuse_storage_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'faces', 'outfits', 'items')
    and split_part(name, '/', 1) = (select auth.uid()::text)
  );
