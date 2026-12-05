# Repository File Map

**Last updated:** 2026-12-04

## Root Directory (`d:\SCOOPY\`)
- `client/` — React + Vite + JavaScript + Tailwind CSS frontend application (see `.ai/CLIENT_STRUCTURE.md`)
- `server/` — Supabase backend organization, security docs, database notes, and future Edge Functions (see `.ai/SERVER_STRUCTURE.md`)
- `database_setup.sql` — Single consolidated PostgreSQL/Supabase setup script (28 tables, explicit category/subcategory/tax FKs, RLS, triggers, views, RPCs, 5 Storage buckets, `NOTIFY pgrst, 'reload schema'`, controlled dev seed data)
- `ref/` — Supplied business & visual design references (`PROJECT_OVERVIEW.md`, `DESIGN.md`, `Scoopy Bliss Ice Cream Logo.png`)
- `.ai/` — Durable project memory (15 markdown docs including `CLIENT_STRUCTURE.md` & `SERVER_STRUCTURE.md`)
- `.gitignore` — Excludes `node_modules/`, `dist/`, `.env*`, and logs
- `README.md` — Root setup & runbook pointing to `client/`, `server/`, and `database_setup.sql`
- `package.json` — Lightweight root script delegator (`dev`, `build`, `lint`, `test`, `postinstall` -> `npm --prefix client ...`) with zero dependencies so VS Code root terminal `npm install` / `npm run dev` work seamlessly
