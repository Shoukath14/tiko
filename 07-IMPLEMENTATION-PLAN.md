# Implementation Plan

Finish and verify each phase before the next.

| Phase | Build | Done when |
|---|---|---|
| 0. Setup | Vite, TypeScript, Tailwind, lint, tests, folders, theme tokens, navigation shell, deploy to Cloudflare Pages | Empty app is live and installable |
| 1. Data core | Dexie schema, Zod schemas, actions, outbox, fixed-ID starter data | Action tests pass; reload keeps data |
| 2. First trackers | check, money, list kinds; tracker screen; quick add; undo | A habit and an expense can be logged offline |
| 3. Cloud | Supabase migrations, row-level security, Google login, sync, status badge | Phone entry appears on laptop; second account sees nothing |
| 4. All types | number, scale, duration, progress, sets, date; custom fields; photos | A custom tracker works with no code change |
| 5. Categories | 12 packs, tracks, topics, CSV import, attendance | All starter trackers usable |
| 6. Today and goals | Today screen, goals, streaks, expected pace | Goals update when entries change |
| 7. Insight | Charts, weekly and monthly review, search | Every kind has a working chart |
| 8. Safety | Export, import, delete data, settings | Export restores into an empty app |
| 9. Reminders | In-app due list, then web push | A test reminder arrives on the phone |
| 10. Polish | Performance with 50,000 entries, accessibility, end-to-end tests, README, MIT licence | All "Done when" items in the overview pass |

Start using the app yourself after phase 3, and note problems in `PROGRESS.md`.

## Tests that must exist
- Streaks across week, month and timezone boundaries
- Attendance formulas, including zero classes
- Goal totals after edit, delete and restore
- Offline changes on two devices, then sync
- Change made while a push is in progress
- Row-level security with two accounts
- Export then import

## Your own setup steps
1. Create a GitHub repository
2. Create a free Supabase project
3. Create Google OAuth credentials and add them to Supabase
4. Create a free Cloudflare account and connect the repository
5. Put the values in `.env.local` and in the hosting settings

## First prompt for the coding agent
> Read AGENTS.md and all numbered documents. Summarise your understanding, list any unclear points, then give your plan for Phase 0. Do not write code until I approve.
