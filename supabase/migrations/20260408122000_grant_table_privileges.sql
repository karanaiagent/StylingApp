-- StyleMuse — fix permission denied (42501)
-- Run EACH statement separately in SQL Editor if "Only singular query allowed".
-- You must see "Success" for every step. If you see "Only SELECT queries allowed",
-- you are in the wrong editor (use SQL Editor → New query, not Logs).

-- STEP 1
grant usage on schema public to anon, authenticated;

-- STEP 2
grant select, insert, update, delete on table public.profiles to anon, authenticated;

-- STEP 3
grant select, insert, update, delete on table public.style_profile to anon, authenticated;

-- STEP 4
grant select, insert, update, delete on table public.wardrobe_items to anon, authenticated;

-- STEP 5
grant select, insert, update, delete on table public.notification_prefs to anon, authenticated;

-- STEP 6
grant select, insert, update, delete on table public.looks to anon, authenticated;

-- STEP 7
grant select, insert, update, delete on table public.outfit_logs to anon, authenticated;

-- STEP 8
grant select, insert, update, delete on table public.saved_looks to anon, authenticated;

-- STEP 9
grant select, insert, update, delete on table public.wardrobe_gaps to anon, authenticated;

-- STEP 10
grant select, insert, update, delete on table public.wishlist to anon, authenticated;

-- STEP 11
grant select, insert, update, delete on table public.notifications to anon, authenticated;

-- STEP 12
grant select, insert, update, delete on table public.weekly_reports to anon, authenticated;

-- STEP 13
grant select, insert, update, delete on table public.usage_counters to anon, authenticated;

-- STEP 14
grant select, insert, update, delete on table public.push_tokens to anon, authenticated;

-- STEP 15 — verify (should show anon + authenticated rows)
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'profiles'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;
