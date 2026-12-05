# Architectural & Business Decisions

**Last updated:** 2026-12-03

---

## Part A: Phase 1 Technical Decisions

### ADR-006 — Client & Server Folder Separation (`client/` & `server/`)
- **Context:** Project reorganized to separate React/Vite frontend (`client/`) from Supabase backend resources (`server/`) while keeping root `database_setup.sql` and `.ai/`.
- **Decision:** All frontend files, `package.json`, Tailwind/Vite/ESLint configs, and `client/.env` live inside `client/`; backend Supabase structure, Edge Function placeholders, security/database/provisioning docs live inside `server/`; root `database_setup.sql` remains the sole SQL setup script. Supabase CLI commands should use `--workdir server` if run from root, unless a root `supabase/config.toml` is later required by the CLI.
- **Status:** Adopted (2026-12-04).

### ADR-001 — Single Vite React + Tailwind CSS (JavaScript) + Supabase Architecture
- **Context:** Phase 1 Master Prompt fixes Frontend = React, Vite, JavaScript, HTML, CSS, Tailwind CSS; Backend/DB = Supabase PostgreSQL, Auth, Storage, RLS, explicitly prohibiting a separate Node.js/Express backend in Phase 1.
- **Decision:** Build the Vite React JavaScript app inside `client/` connecting directly via `@supabase/supabase-js` using only the publishable/anon key, enforced by strict database RLS and `is_admin()` checks.
- **Status:** Adopted for Phase 1.

### ADR-002 — Single Root `database_setup.sql`
- **Context:** Section 17 mandates exactly one primary database setup file (`database_setup.sql`), safe to review and apply without silently dropping existing tables.
- **Decision:** Keep the entire schema, constraints, indexes, triggers, helper functions, views, RLS policies, Storage policies, and clearly labelled seed data in `database_setup.sql` using idempotent/non-destructive guards (`CREATE TABLE IF NOT EXISTS`, `ON CONFLICT DO NOTHING` for seeds).
- **Status:** Adopted for Phase 1.

### ADR-003 — Normalized `flavours` & `sizes` Tables + Separated `customers` Table
- **Context:** Section 10 requires reusable flavours and sizes assigned selectively to products; Section 14 requires customer records even before customer login UI exists.
- **Decision:** Add `flavours` and `sizes` lookup tables linked via optional FKs on `product_variants` (in addition to `variant_label` and `price_difference`), and keep `customers` as a dedicated entity with nullable `profile_id` FK to `profiles`.
- **Status:** Proposed in `DATABASE_SCHEMA.md`.

### ADR-004 — Scoopy Bliss Palette & WCAG 2.2 AA Contrast
- **Context:** Primary pink `#E94F83` with white text is ~3.6:1 contrast (passes large/bold text, borderline for small normal text); supporting green `#8CBF88` with white text fails contrast.
- **Decision:** Use `#38251F` (Deep Chocolate) for text on `#FFF9F0`, `#F9DCE7`, `#FFE5D2`, `#FFFFFF`, and `#8CBF88`; use `#C9366C` (Deep Rose) where small white-text buttons/badges need `>= 4.5:1` contrast, while reserving `#E94F83` for primary accents, icons, and large/bold CTAs. Pair all statuses with text labels and icons.
- **Status:** Proposed.

### ADR-005 — Logo Asset Handling
- **Context:** `ref/PROJECT_OVERVIEW.md` §2 says "Original logo to be designed", while `ref/Scoopy Bliss Ice Cream Logo.png` is present in `ref/`.
- **Decision:** Keep `ref/Scoopy Bliss Ice Cream Logo.png` untouched and derive optimized web assets for the Admin Sidebar/Login/Favicon.
- **Status:** Proposed.

---

## Part B: Unresolved Business Decisions & Phase 1 Blockers

### Implementation / Verification Blockers (Need Attention Before Live Testing)
| ID | Blocker | Impact |
| --- | --- | --- |
| BLK-001 | **User authorization required** (Section 24) | No application code or `database_setup.sql` may be written until explicitly authorized. |
| BLK-002 | **Supabase Project Credentials & SQL Execution** | Testing real Admin login, RLS, CRUD persistence, and Storage uploads requires a Supabase project URL + anon key, running `database_setup.sql`, creating/verifying buckets, and provisioning the first admin user in Supabase Auth. |
| BLK-003 | **`git` CLI missing from PATH** (`ENV-001`) | Git initialization and commits cannot run until Git for Windows is installed/added to PATH. |

### Unresolved Business Facts (Do NOT Fabricate — Stored as Configurable Settings / Seeded Dev Data)
| ID | Question / Topic | Phase 1 Handling |
| --- | --- | --- |
| BIZ-001 | Operating city and delivery area in Karnataka | Left `null`/editable in `business_settings`. |
| BIZ-002 | Business contact phone, email, store address | Left `null`/editable in `business_settings` (never invented). |
| BIZ-003 | Final product list, SKUs, prices, images, flavours, sizes | Clearly labelled development seed data (`is_seed_data = true`); editable via Admin Panel. |
| BIZ-004 | Customization groups, options, and extra charges | Editable in Admin Customizations; seeded with clearly marked dev examples. |
| BIZ-005 | Sales calculation edge cases (e.g., whether Cash-on-Delivery uncollected orders count before delivery/payment) | Documented rule: valid sales exclude unpaid, `Cancelled`, and `Refunded` orders (`payment_status = 'paid'` & `status NOT IN ('Cancelled','Refunded')`). |
| BIZ-006 | Confirmation of `ref/Scoopy Bliss Ice Cream Logo.png` as final logo | Used as default admin brand mark; replaceable via Admin Settings (`brand-logo` bucket). |
