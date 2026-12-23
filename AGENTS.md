# Instructions for the coding agent

You are building **Tiko v1**, a manual-only personal tracker.

## Read first, in this order
1. `01-OVERVIEW.md`
2. `02-REQUIREMENTS.md`
3. `03-TRACKERS.md`
4. `04-ARCHITECTURE.md`
5. `05-DATA-AND-SYNC.md`
6. `06-DESIGN.md`
7. `07-IMPLEMENTATION-PLAN.md`

## Rules
- Work one phase at a time. Stop after each phase, report what was done and how to test it, and wait for approval.
- Do not build AI features in v1.
- UI code never writes to the database. All writes go through `src/core/actions`.
- TypeScript strict mode. No `any` without a comment explaining it.
- Validate all input with Zod, including imports and synced rows.
- Free and open-source libraries and free service tiers only. Never enable billing.
- Never commit secrets. Only the Supabase URL and public (anon or publishable) key belong in the app.
- Use the latest stable versions when setting up, pin them, and commit the lock file.
- Write tests for actions, calculations and sync.
- If the documents conflict or something is missing, ask. Do not guess.
- Keep a `PROGRESS.md` with completed tasks, decisions and open issues.
