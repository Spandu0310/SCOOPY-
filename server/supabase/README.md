# Supabase Platform & CLI Notes (`server/supabase/`)

- The single consolidated SQL setup script remains at the project root: `../../database_setup.sql`.
- Do not duplicate SQL setup files inside `server/supabase/`.
- **Supabase CLI Compatibility:** Supabase CLI is not currently installed in this environment (`where.exe supabase` returned none). If you install the Supabase CLI later:
  - Prefer running CLI commands with `--workdir server` (for example, `supabase --workdir server functions list`).
  - If a workflow requires a root-level `supabase/` directory (`config.toml`), keep `supabase/config.toml` at root only when initialized by `supabase init` and continue referencing root `database_setup.sql` as the single schema source of truth.
