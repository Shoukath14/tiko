# Tiko

Tiko is a fast, local-first personal tracker built with React, TypeScript, Dexie (IndexedDB), Tailwind CSS, and Supabase.

## Features (v1)
- **Local-first & Offline**: Works completely offline in IndexedDB and syncs in the background when signed in.
- **12 Starter Categories & 9 Tracker Kinds**: `check`, `number`, `scale`, `duration` (with timer), `money` (stored in paise, shown in ₹), `progress`, `sets`, `date`, and `list`.
- **Custom Trackers & Fields**: Create/rename/reorder/hide categories and trackers, and add 11 custom field types (including compressed WebP photos).
- **Tracks & Topics**: Organize subjects/skills with 1-level nested topics, CSV import (`topic,subtopic,target_date,hours`), and attendance calculations.
- **Today, Goals, Insight & Review**: Goal rings with expected pace, Top 3 priorities, scheduled-day streaks, Recharts + SVG heatmap charts, MiniSearch global search, and weekly/monthly reviews.
- **Safety & Reminders**: JSON/CSV export, Zod-validated JSON import, delete-my-data, in-app due reminders, and Web Push via Supabase Edge Functions.

## Local Development
```bash
npm install
npm run dev
```

## Scripts
- `npm run typecheck` — strict TypeScript check
- `npm run lint` — ESLint
- `npm run test:run` — Vitest unit & integration tests
- `npm run build` — production build + PWA manifest/service worker
- `npx playwright test` — end-to-end tests (requires Playwright browser install: `npx playwright install chromium`)

## Cloud Setup (Optional)
1. Create a Supabase project and run the SQL migrations in `supabase/migrations/`.
2. Enable Google OAuth in Supabase Auth.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_VAPID_PUBLIC_KEY`.
4. Deploy `supabase/functions/send-reminders` with `VAPID_*` secrets for Web Push.
