-- AI-generated remix looks: one cover image per look, stored per user.
-- local_id matches the on-device remix id (not a uuid).

alter table public.looks
  add column if not exists local_id text,
  add column if not exists generation_status text not null default 'pending',
  add column if not exists match_version integer,
  add column if not exists piece_snapshot jsonb,
  add column if not exists short_items_line text,
  add column if not exists description text;

alter table public.looks
  drop constraint if exists looks_generation_status_check;

alter table public.looks
  add constraint looks_generation_status_check
  check (generation_status in ('pending', 'generating', 'ready', 'failed'));

alter table public.looks
  drop constraint if exists looks_user_local_id_key;

alter table public.looks
  add constraint looks_user_local_id_key unique (user_id, local_id);

grant select, insert, update, delete on table public.looks to service_role;
