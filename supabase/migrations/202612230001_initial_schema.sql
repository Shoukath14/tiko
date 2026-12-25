-- Tiko v1 initial schema, triggers, indexes, RLS, and private photos bucket

create or replace function public.tiko_set_server_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

-- 1. categories
create table if not exists public.categories (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  name text not null,
  icon text not null,
  sort integer not null default 0,
  hidden boolean not null default false,
  primary key (user_id, id)
);

-- 2. trackers
create table if not exists public.trackers (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  category_id uuid not null,
  name text not null,
  kind text not null,
  fields jsonb not null default '[]'::jsonb,
  schedule jsonb,
  config jsonb not null default '{}'::jsonb,
  hidden boolean not null default false,
  primary key (user_id, id)
);

-- 3. tracks
create table if not exists public.tracks (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  category_id uuid not null,
  name text not null,
  status text not null default 'active',
  target_date text,
  primary key (user_id, id)
);

-- 4. topics
create table if not exists public.topics (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  track_id uuid not null,
  parent_id uuid,
  name text not null,
  status text not null default 'todo',
  target_date text,
  est_hours double precision,
  sort integer not null default 0,
  primary key (user_id, id)
);

-- 5. entries
create table if not exists public.entries (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  tracker_id uuid not null,
  track_id uuid,
  topic_id uuid,
  local_date text not null,
  occurred_at timestamptz not null,
  data jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);

-- 6. goals
create table if not exists public.goals (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  name text not null,
  tracker_ids uuid[] not null,
  track_id uuid,
  period text not null,
  metric text not null,
  field text,
  target double precision not null,
  active boolean not null default true,
  primary key (user_id, id)
);

-- 7. links
create table if not exists public.links (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  from_entry_id uuid not null,
  to_entry_id uuid not null,
  relation text not null,
  primary key (user_id, id)
);

-- 8. reminders
create table if not exists public.reminders (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  tracker_id uuid,
  entry_id uuid,
  title text not null,
  next_fire_at timestamptz not null,
  repeat text not null default 'none',
  timezone text not null default 'Asia/Kolkata',
  enabled boolean not null default true,
  primary key (user_id, id)
);

-- 9. push_subscriptions
create table if not exists public.push_subscriptions (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  endpoint text not null,
  keys jsonb not null,
  primary key (user_id, id)
);

-- 10. settings
create table if not exists public.settings (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp(),
  accent text not null default 'mint',
  week_start text not null default 'monday',
  currency text not null default 'INR' check (currency = 'INR'),
  timezone text not null default 'Asia/Kolkata',
  primary key (user_id, id)
);

-- Indexes
create index if not exists idx_entries_tracker_date on public.entries (user_id, tracker_id, local_date);
create index if not exists idx_entries_track on public.entries (user_id, track_id);

do $$
declare
  tbl text;
  tables text[] := array[
    'categories', 'trackers', 'tracks', 'topics', 'entries',
    'goals', 'links', 'reminders', 'push_subscriptions', 'settings'
  ];
begin
  foreach tbl in array tables loop
    execute format(
      'create index if not exists idx_%I_sync on public.%I (user_id, server_updated_at, id)',
      tbl, tbl
    );

    execute format(
      'drop trigger if exists trg_%I_server_updated_at on public.%I',
      tbl, tbl
    );
    execute format(
      'create trigger trg_%I_server_updated_at before insert or update on public.%I for each row execute function public.tiko_set_server_updated_at()',
      tbl, tbl
    );

    execute format('alter table public.%I enable row level security', tbl);

    execute format('drop policy if exists %I_select_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_select_own on public.%I for select using ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_insert_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_insert_own on public.%I for insert with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_update_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_update_own on public.%I for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists %I_delete_own on public.%I', tbl, tbl);
    execute format(
      'create policy %I_delete_own on public.%I for delete using ((select auth.uid()) = user_id)',
      tbl, tbl
    );
  end loop;
end
$$;

-- Private photos bucket
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "photos_select_own" on storage.objects;
create policy "photos_select_own"
on storage.objects for select
using (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "photos_insert_own" on storage.objects;
create policy "photos_insert_own"
on storage.objects for insert
with check (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "photos_update_own" on storage.objects;
create policy "photos_update_own"
on storage.objects for update
using (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "photos_delete_own" on storage.objects;
create policy "photos_delete_own"
on storage.objects for delete
using (
  bucket_id = 'photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
