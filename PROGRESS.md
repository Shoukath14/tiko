# Tiko v1 Progress

## Decisions
- **Package manager**: Use `npm` with exact pinned versions in `package.json` and commit `package-lock.json` (`pnpm` is not installed in this environment).
- **Deployment**: Phase 0 verifies the production build and PWA installability locally and adds `public/_headers`. Deployment is done by connecting the GitHub repository to Cloudflare Pages; Phase 0 is considered complete once the live app installs on phone.
- **Currency & week start**: Default currency is `INR` (`₹`), fixed to `INR` in `settings.currency` for v1 (no other currencies in v1). Default `week_start` is Monday, changeable in Settings.
- **Custom fields**: Allowed on all 9 tracker kinds. Stored in `entry.data.custom` keyed by field ID so renaming is safe and cannot clash with built-in keys. Image fields hold one photo each in v1.

## Completed Tasks
- [x] Phase 0 (local): Vite, React, TypeScript strict mode, Tailwind CSS v4, ESLint, Vitest + React Testing Library, `vite-plugin-pwa`, bundled Inter & Space Grotesk fonts, theme tokens & accent presets, responsive navigation shell, `public/_headers`, and passing `typecheck`, `lint`, `test:run`, and `build`.
- [ ] Phase 0 (deploy): Push to GitHub, connect Cloudflare Pages, and verify PWA install on phone.

## Open Issues
- None.
