# Scoopy Bliss — Client & Server Architecture

**Tagline:** *Every Scoop, A Little Happiness!*  
**Phase:** Phase 1 — Admin Panel & Supabase Database Foundation

---

## Repository Structure
- `client/` — React + Vite + JavaScript + Tailwind CSS Admin Panel frontend
- `server/` — Supabase backend organization (`supabase/`, `services/`, `security/`, `database/`, `utils/`, `README.md`)
- `database_setup.sql` — Single consolidated PostgreSQL/Supabase schema, RLS, triggers, views, Storage buckets & dev seed file (kept at project root)
- `ref/` — Supplied business & design references
- `.ai/` — Durable project memory and architecture documentation

---

## Setup & Commands

### 1. Client Setup (`client/`)
```bash
cd client
npm install
```

Configure `client/.env` from `client/.env.example` (never put `service_role` keys in `.env`):
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Run client development, lint, tests, and build:
```bash
npm --prefix client run dev
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
```

### 2. Database Setup (`database_setup.sql`)
1. Open your target Supabase Project -> **SQL Editor**.
2. Review `database_setup.sql` and execute it manually.
3. Provision the first administrator securely using `server/utils/ADMIN_PROVISIONING.md`.
