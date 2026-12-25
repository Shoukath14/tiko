# Tiko v1 Progress

## Decisions
- **Package manager**: Use `npm` with exact pinned versions in `package.json` and commit `package-lock.json` (`pnpm` is not installed in this environment).
- **Deployment**: Phase 0 verifies the production build and PWA installability locally and adds `public/_headers`. Deployment is done by connecting the GitHub repository to Cloudflare Pages; Phase 0 is considered complete once the live app installs on phone.
- **Currency & week start**: Default currency is `INR` (`₹`), fixed to `INR` in `settings.currency` for v1 (no other currencies in v1). Default `week_start` is Monday, changeable in Settings.
- **Custom fields**: Allowed on all 9 tracker kinds. Stored in `entry.data.custom` keyed by field ID so renaming is safe and cannot clash with built-in keys. Image fields hold one photo each in v1.

## Completed Tasks
- [x] Phase 0 (local): Vite, React, TypeScript strict mode, Tailwind CSS v4, ESLint, Vitest + React Testing Library, `vite-plugin-pwa`, bundled Inter & Space Grotesk fonts, theme tokens & accent presets, responsive navigation shell, `public/_headers`, and passing `typecheck`, `lint`, `test:run`, and `build`.
- [x] Phase 0 (deploy): Push to GitHub, connect Cloudflare Pages, and verify PWA install on phone (`tiko-yuv.pages.dev`).
- [x] Phase 1: Data core — Dexie schema, Zod schemas, actions with atomic outbox writes, fixed-ID starter data, and unit tests.
- [x] Phase 2: First trackers (`check`, `money`, `list` kinds, Quick Add, Tracker/Category/All/Today screens, and Undo toast).
- [x] Phase 3: Cloud — Supabase SQL migration, RLS policies, private `photos` bucket, Google Auth provider, pull/claim/push sync engine, `SyncBadge`, Settings Account UI, and sync unit tests.
- [x] Phase 4: All types — `number`, `scale`, `duration` (with timer), `progress`, `sets`, `date`; 11 custom field types stored in `entry.data.custom`; WebP photo compression & offline blob queue; Category & Tracker builder modals.
- [x] Phase 5: Categories — 12 packs in `src/packs/starters.ts`, Tracks & 1-level nested Topics (`TrackPage`), CSV import with preview & row errors, track/topic linking in Quick Add, move-track-across-categories, and Attendance calculations & summary.
- [x] Phase 6: Today and goals — scheduled-day streaks (`calculateStreak`), goal evaluation & expected pace (`evaluateGoal`, respecting `week_start`), `ProgressRing`, `GoalsPage` + `GoalModal`, and full `TodayPage` (goal rings, Top 3 priorities, due/overdue items, habits with streaks, next exams/deadlines).
- [x] Phase 7: Insight — Recharts + custom SVG `Heatmap` for all 9 tracker kinds (`week`, `month`, `year`, `all` ranges, tap-to-filter date, empty state), `MiniSearch` global search on `AllPage`, and `ReviewPage` (Weekly & Monthly totals, comparisons, Wins & blockers).
- [x] Phase 8: Safety — JSON v1 export, per-tracker CSV export, Zod-validated JSON import with preview & merge-by-ID (`ImportModal`), explicit v1 photo exclusion notice, and `Delete my data` with multi-device sign-out warning.
- **Licensing**: Keeping Tiko private/personal for v1 (until after future AI integration); skipping MIT `LICENSE` file in Phase 10.
- [x] Phase 9: Reminders — recurrence & due helpers (`reminders.ts`), `savePushSubscription` action, Service Worker `sw-push.js`, `RemindersSection` in Settings (with local test notification & Web Push subscribe), **Reminders due** on `TodayPage` (Done + Snooze 1h), and Supabase `send-reminders` Edge Function + `pg_cron` migration.
- [x] Phase 10: Polish — route & chart code-splitting (`App.tsx`, `TrackerPage.tsx`), 50-item windowed entry list + 50,000-entry benchmark (`phase10-performance.test.ts`), skip-to-content accessibility link (`Layout.tsx`), Playwright config & E2E spec (`playwright.config.ts`, `e2e/tiko.spec.ts`), and `README.md` (MIT licence skipped per user decision).

## Open Issues
- None.
