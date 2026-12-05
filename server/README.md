# Scoopy Bliss — Backend Resources (`server/`)

**Backend Platform:** Supabase (PostgreSQL, Auth, Storage, Row Level Security, and future Edge Functions)  
**Primary Database Script:** `../database_setup.sql` (kept at the repository root as the single primary SQL setup file)

> **Technology Stack Note:** This project uses Supabase directly via `@supabase/supabase-js` and strict database RLS. Do **not** introduce a separate Node.js/Express server unless explicitly authorized.

## Folder Responsibilities
- `supabase/` — Supabase CLI notes and future `functions/` directory.
  - **CLI Compatibility Note:** When running the Supabase CLI from the repository root, pass `--workdir server` (e.g. `supabase --workdir server status`) or, if root-level CLI auto-discovery is required later, maintain `supabase/` at the root pointing to the same linked project without duplicating `database_setup.sql`.
- `supabase/functions/` — Reserved for future Supabase Edge Functions (e.g., Phase 5 payment webhook verification).
- `services/` — Documentation of Supabase platform services (Auth, Views, RPCs, Storage buckets).
- `security/` — Documentation of RLS policies, `is_admin()`, role-escalation guards, and Storage authorization.
- `database/` — Schema notes, normalization decisions, and snapshot integrity rules referencing `../database_setup.sql`.
- `utils/` — Operational guides such as secure administrator provisioning.
