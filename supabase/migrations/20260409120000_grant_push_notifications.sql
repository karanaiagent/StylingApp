-- Phase 7 — ensure API roles can use push_tokens + notifications
-- Run each statement alone if your SQL Editor allows only singular queries.

-- STEP 1
grant select, insert, update, delete on table public.push_tokens to anon, authenticated;

-- STEP 2
grant select, insert, update, delete on table public.notifications to anon, authenticated;
