# StyleMuse Supabase

## Auth email link says “site can’t be reached”

That is **not** the Expo app failing. The confirmation link verifies on Supabase, then redirects to **Site URL**. If Site URL is `http://localhost:…`, a phone browser cannot open it.

### Fix A — best for development (recommended)

1. Dashboard → **Authentication → Providers → Email**
2. Turn **Confirm email** **OFF**
3. New signups can log in immediately (no email link)

### Fix B — keep confirm email, fix the redirect

1. Dashboard → **Authentication → URL Configuration**
2. **Site URL** set to your project URL, e.g.  
   `https://jvkokgsoeguokdqflwhe.supabase.co`
3. **Redirect URLs** add:
   - `https://jvkokgsoeguokdqflwhe.supabase.co/**`
   - `stylingapp://**`
   - `exp://**` (Expo Go, optional)
4. Save

Then: open the email link once → ignore a boring Supabase page → return to the app → **Log in**.

### Confirm an existing user who never got a working link

SQL Editor:

```sql
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email = 'etakhushi@gmail.com';
```

Then log in with email + password.

---

## Phase 3 — apply the schema

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** → **New query**.
3. Open `migrations/20260408120000_init_schema.sql` from this folder.
4. Paste the full file into the editor → **Run**.
5. Confirm in **Table Editor** that these tables exist:
   - `profiles`, `style_profile`, `wardrobe_items`, `looks`, `outfit_logs`
   - `saved_looks`, `wardrobe_gaps`, `wishlist`, `notifications`
   - `notification_prefs`, `weekly_reports`, `usage_counters`, `push_tokens`

## Existing auth users (signed up before this migration)

The trigger only runs for **new** signups. For users already in **Authentication → Users**, run:

```sql
insert into public.profiles (id, full_name, email, onboarding_step)
select
  id,
  coalesce(raw_user_meta_data->>'full_name', ''),
  coalesce(email, ''),
  'skin_intro'
from auth.users
on conflict (id) do nothing;

insert into public.notification_prefs (user_id)
select id from auth.users
on conflict (user_id) do nothing;
```

## What Phase 3 does / does not do

- **Does:** creates tables, RLS (own rows only), new-user profile trigger  
- **Does not yet:** upload photos to Storage, or sync wardrobe/onboarding from the app  

Those are Phase 4 (Storage) and Phase 5 (app data sync).

---

## Phase 4 — Storage buckets

Some Dashboard SQL Editor modes allow **only one statement per Run**.

### Option A — UI buckets + SQL policies (easiest)

1. Open **Storage** → **New bucket** four times (all **Private**):
   - `avatars`
   - `faces`
   - `outfits`
   - `items`
2. Open **SQL Editor** → run **Steps 2–9 one at a time** from  
   `migrations/20260408121000_storage_buckets.sql`  
   (copy only the SQL under each STEP comment, then Run).

### Option B — all SQL, one step at a time

1. Open `migrations/20260408121000_storage_buckets.sql`.
2. Run **STEP 1** alone (creates buckets).
3. Run **STEP 2** alone, then **STEP 3**, … through **STEP 9**.
4. Confirm in **Storage**: four private buckets listed.

### Path + policy rule

- Object paths must start with the user’s auth id: `<userId>/...`
- RLS allows each signed-in user to read/write/delete **only** their own folder in those four buckets
- App helpers live in `src/lib/api/storage.ts` (`uploadUserImage`, `createSignedImageUrl`, `removeUserImage`)

### What Phase 4 does / does not do

- **Does:** create private buckets + folder RLS + TypeScript upload helpers  
- **Does not yet:** auto-upload wardrobe photos or sync rows from the app  

That is Phase 5 (app data sync).

---

## Fix: permission denied for table (empty Table Editor)

If the app logs `[sync] … permission denied for table profiles`, run this **one** statement in SQL Editor:

```sql
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
```

(Also in `migrations/20260408122000_grant_table_privileges.sql`.)

Then reload the app, sign in again, and re-check Table Editor.

---

## Phase 5 — App data sync

Wired in the app (no extra SQL once grants are applied):

| Local action | Cloud write |
|---|---|
| Login / session restore | Hydrate `profiles`, `style_profile`, `notification_prefs`, `wardrobe_items` |
| Onboarding step / DNA done / retake | Upsert `profiles` + `style_profile` |
| Profile edit | Upsert `profiles` |
| Add / edit wardrobe item | Upsert `wardrobe_items` + upload image to Storage `items` |
| Soft-delete / undo / hard-purge | Update or delete `wardrobe_items` |
| Notification prefs toggle | Upsert `notification_prefs` |

### How to verify

1. Restart Expo (`npx expo start -c`) so the new sync code loads.
2. Sign in.
3. Complete onboarding (or open an account that already finished DNA).
4. Add a wardrobe item.
5. In Supabase **Table Editor** confirm rows in `profiles`, `style_profile`, `wardrobe_items`.
6. In **Storage → items** confirm a file under `<user-id>/…`.

### Still local-only (later phases)

Looks/remix, journal/outfit_logs, wishlist, weekly reports, push token rows.

---

## Phase 6 — Edge Functions (AI)

### What’s in the repo

| Function | Status | Role |
|---|---|---|
| `analyze-skin` | **Implemented** | Face → Style DNA JSON; upserts `style_profile` |
| `confirm-tone` | **Implemented** | Undertone quiz; low-confidence tiebreaker (no Gemini) |
| `tag-outfit` | **Implemented** | One clothing photo → category, colour, pattern, style |
| `generate-remix` | **Implemented** | One look → one model-worn outfit image, saved to that user |
| `daily-look` | Stub (501) | Today’s look (still on-device) |
| `wardrobe-gaps` | Stub (501) | Smart Buy gaps (still on-device) |

Shared code: `functions/_shared/` (`cors`, `auth`, `ai`).

App wiring: onboarding **Analyzing** screen calls `analyzeSkin` → Edge Function only (no local/mock fallback).

### Deploy (you do this once)

1. Install CLI if needed: `npm i -g supabase` (or use `npx supabase`).
2. Login + link:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

3. Deploy (API mode works without Docker):

```bash
npx supabase functions deploy analyze-skin --use-api
npx supabase functions deploy confirm-tone --use-api
npx supabase functions deploy tag-outfit --use-api
npx supabase functions deploy generate-remix --use-api
npx supabase functions deploy daily-look --use-api
npx supabase functions deploy wardrobe-gaps --use-api
```

4. Gemini vision (Dashboard → **Edge Functions → Secrets**):

```bash
npx supabase secrets set GEMINI_API_KEY=your-key
npx supabase secrets set GEMINI_VISION_MODEL=gemini-3.5-flash-lite
npx supabase secrets set GEMINI_IMAGE_MODEL=gemini-nano-banana-3
```

Without `GEMINI_API_KEY`, `analyze-skin` returns **503** (`Scan is unavailable right now`) — never a mock.

5. Reload the app → sign in → retake / run skin analysis.  
   Function logs should show `[gemini] model=gemini-3.5-flash-lite durationMs=… tokens…`.  
   Storage → `faces` should show an upload; `style_profile` should update.

---

## Phase 7 — Push tokens + notification cloud polish

### What the app does now

| Event | Cloud / device |
|---|---|
| Login / bootstrap | Sync notification prefs → rebuild local OS schedules; register Expo push token into `push_tokens` |
| Allow notifications | Register / refresh push token |
| Prefs toggle | Already upserts `notification_prefs` (Phase 5) |
| Logout / delete account | Delete that user’s rows in `push_tokens`, cancel local schedules |
| Inbox | If `notifications` table has rows, hydrate the in-app bell (else keep local seed) |

### SQL you may need (same GRANT issue as tables)

Run one-by-one in SQL Editor if Table Editor / API returns permission denied:

```sql
grant select, insert, update, delete on table public.push_tokens to anon, authenticated;
```

```sql
grant select, insert, update, delete on table public.notifications to anon, authenticated;
```

### How to verify

1. Reload app, sign in, allow notifications (real device preferred; simulators often have no push token).
2. Metro may log `[push] token registered`.
3. **Table Editor → `push_tokens`** — row with your `user_id` + token.
4. Log out → that user’s push_tokens rows should disappear.
5. Server-sent pushes (cron “7 AM look”) are **not** fully built yet — tokens are stored so Phase 7+ can send them later.
