# Architecture and Tech Stack

```mermaid
flowchart TD
  UI[React screens] --> A[Actions layer]
  A --> L[(IndexedDB via Dexie)]
  L --> UI
  L <--> S[Sync engine]
  S <--> C[(Supabase Postgres)]
  UI --> ST[Supabase Auth and Storage]
  J[Scheduled job] --> E[Edge Function] --> P[Web push]
  C --> E
```

## Stack
| Part | Choice |
|---|---|
| Language | TypeScript (strict) |
| App | React, Vite, React Router |
| Styling | Tailwind CSS, CSS variables |
| Icons | Lucide |
| Local data | Dexie, dexie-react-hooks |
| Validation, forms | Zod, React Hook Form |
| Dates | date-fns |
| Charts | Recharts (heatmap as a small custom SVG) |
| Search | MiniSearch |
| Installable app | vite-plugin-pwa |
| Cloud | Supabase: Auth, Postgres, Storage, Edge Functions |
| Hosting | Cloudflare Pages |
| Tests | Vitest, React Testing Library, Playwright |

## Folders
```
src/
  app/          routes, layout, providers
  core/
    actions/    the only place that writes data
    db/         Dexie schema and migrations
    sync/       push, pull, outbox, files
    calc/       streaks, attendance, goals
    schema/     Zod schemas
  kinds/        one module per tracker type: form, view, chart
  packs/        one folder per category: templates, optional screens
  features/     today, goals, review, search, settings
  ui/           shared components and theme
supabase/       migrations, functions
tests/
```

## Extension points
- **New category:** add a pack, or create it in the app
- **New tracker type:** add one module in `kinds/` and register it
- **Agent later:** it calls the same functions in `core/actions`
- **Connectors later:** separate modules that create entries through actions

## Performance
Load routes and charts on demand, query entries by tracker and date, virtualise long lists, and never block the UI on the network.

## Environment
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_VAPID_PUBLIC_KEY=
```
The private push key and service key stay in Supabase secrets.

## Free-plan limits (checked December 2026, recheck at setup)
500 MB database, 1 GB file storage, 5 GB egress, 2 active projects, pause after 1 week of inactivity, no automatic backups.
