# Data, Sync and Security

## Common columns
`id uuid`, `user_id uuid`, `created_at`, `updated_at`, `deleted_at` (null if active), `server_updated_at` (set by a Postgres trigger on every write). Cloud primary key: `(user_id, id)`.

## Tables
| Table | Columns |
|---|---|
| categories | name, icon, sort, hidden |
| trackers | category_id, name, kind, fields jsonb, schedule jsonb, config jsonb, hidden |
| tracks | category_id, name, status, target_date |
| topics | track_id, parent_id, name, status, target_date, est_hours, sort |
| entries | tracker_id, track_id?, topic_id?, local_date, occurred_at, data jsonb |
| goals | name, tracker_ids uuid[], track_id?, period, metric, field, target, active |
| links | from_entry_id, to_entry_id, relation |
| reminders | tracker_id?, entry_id?, title, next_fire_at, repeat, timezone, enabled |
| push_subscriptions | endpoint, keys jsonb |
| settings | accent, week_start (default monday), currency (fixed to `INR` in v1), timezone |

Local only: `outbox` (table, record_id, changed_at), `blobs` (photos waiting to upload), `sync_state` (cursor per table).

`local_date` (YYYY-MM-DD in the user's timezone) drives days and streaks. `occurred_at` is UTC.

Indexes: entries `(tracker_id, local_date)`, `(track_id)`; every synced table `(user_id, server_updated_at, id)`.

## Actions
`createEntry`, `updateEntry`, `deleteEntry`, `restoreEntry`, and the same for trackers, categories, tracks, topics, goals and reminders. Each validates input, then writes the record and its outbox row in one transaction.

## Starter data
Starter categories and trackers have fixed IDs generated from their template key, so two devices never create duplicates. A hidden or deleted starter is never recreated.

## Sync
- **When:** app open, after a change (debounced), on reconnect, on returning to the app
- **First sign-in:** pull first, then claim local records for the user and upload those the server does not have
- **Push:** upsert outbox records in batches, parents before children; remove from outbox on success, unless changed again meanwhile
- **Pull:** rows with `server_updated_at` after the cursor, minus a 1 minute overlap, paged by `(server_updated_at, id)`
- **Never** overwrite a local record that is still in the outbox
- **Conflict:** the last write to reach the server wins (an old offline edit can therefore replace a newer one)
- **Failure:** retry with backoff and show the error state
- **Sign-out:** warn if changes are waiting, then clear local data

Show one status: Synced, N waiting, Offline, or Sync error.

## Login
Google sign-in through Supabase Auth is the main method. Supabase's built-in email sending is very restricted, so do not rely on email links without your own mail provider. The app also works without an account.

## Security
- Row-level security on every table: `(select auth.uid()) = user_id` for select, insert, update and delete
- Private `photos` bucket, path `{user_id}/{uuid}.webp`, policies limited to the owner's folder
- Compress photos before saving (long side about 1280 px)
- Content security policy set through Cloudflare headers
- Never render user text as HTML
- Test that a second account cannot read or write the first account's data

## Backup
Export JSON (everything, with a format version) and CSV per tracker. Import validates, previews and merges by ID. Photos are not in the v1 export, and the app must say so.

## Delete my data
Removes the user's cloud rows and photos, then clears the device. Warn the user to sign out other devices first.

## Reminders
A scheduled Supabase job calls an Edge Function that sends due web push messages and moves `next_fire_at` forward. Delivery on phones can vary, and iPhone needs the app on the home screen. In-app due lists work without push.
