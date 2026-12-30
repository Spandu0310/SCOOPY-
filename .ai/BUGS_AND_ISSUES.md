# Bugs and Issues

**Last updated:** 2026-12-04

## Open / Resolved Issues

| ID | Area | Severity | Description | Status / Mitigation |
| --- | --- | --- | --- | --- |
| ENV-001 | Local Tooling | Medium | `git` CLI is not recognized in PowerShell PATH. | Install Git for Windows or add to PATH before committing. |
| ENV-003 | Local Tooling | Low | Supabase CLI is not installed locally (`where.exe supabase` returned none). | Documented `--workdir server` / root compatibility in `server/supabase/README.md` and `.ai/SERVER_STRUCTURE.md`. |
| DOC-001 | Admin SQL Provisioning | Resolved | User initially pasted a `NEXORA` SQL snippet; then hit `P0001` in `prevent_non_admin_role_escalation()` because Supabase SQL Editor sets `current_setting('role', true) = 'none'` when `session_user = 'postgres'`. | Fixed `prevent_non_admin_role_escalation()` in `database_setup.sql` to allow `session_user IN ('postgres', 'supabase_admin')` when no API role switch is active, while keeping client escalation blocked. |
| ENV-002 | Supabase Execution | Pending Manual SQL | Updated `database_setup.sql` (28 tables, 18 numbered sections, explicit `products_subcategory_id_fkey` / `products_tax_rule_id_fkey`, `adjust_product_stock()`, `banner-images` bucket, `NOTIFY pgrst, 'reload schema';`) has NOT been executed against live Supabase per manual-execution rule. | User executes updated `database_setup.sql` (or the targeted migration snippet) in Supabase SQL Editor to resolve live `"Could not find a relationship between 'products' and 'subcategory_id' in the schema cache"` error, then tests Products CRUD live. |
| BUG-001 | Products Relation Embed | Fixed in Code (SQL Pending Manual Run) | PostgREST threw `"Could not find a relationship between 'products' and 'subcategory_id' in the schema cache"` because (1) live DB lacked the upgraded `subcategory_id` / `tax_rule_id` FKs & schema reload, and (2) `productService.js` used ambiguous column-alias embed `subcategories:subcategory_id` instead of explicit FK disambiguation (`categories:categories!products_subcategory_id_fkey`). | Fixed `productService.js`, `categoryService.js`, `ProductsPage.jsx`, and `database_setup.sql` (`NOTIFY pgrst, 'reload schema';`). Pending user executing SQL in Supabase SQL Editor. |
| REF-001/002/003 | References | Low | `ref/DESIGN.md` supermarket wording, missing Frosty Delights screenshot, and logo wording conflict. | Resolved per `.ai/PROJECT_CONTEXT.md` & `.ai/DECISIONS.md`. |
| BUG-002 | Admin routing | Fixed | `client/src/main.jsx` mounted a stale `App.jsx` route table. Sidebar targets that exist only in `AdminRoutes.jsx` (Inventory, Suppliers, Banners, Staff, Tax & GST, Activity) did not match a child route, so those screens never rendered. The operations dashboard itself is `DashboardPage` at `/admin`. There is no separate customer-dashboard route or component in this Phase 1 tree. | `App.jsx` now renders `AdminRoutes` only. No duplicate pages were added. |

## 2026-12-07 — `gen_random_bytes(integer)` & `place_customer_order` RPC 404 Fix
- **Root Cause 1:** `public.place_customer_order(p_payload jsonb)` in `database_setup.sql` had `SET search_path = public`, excluding Supabase's `extensions` schema where `pgcrypto` (`gen_random_bytes`) is installed. Fixed to `SET search_path = public, extensions`.
- **Root Cause 2:** `place_customer_order` returned `404 PGRST202` before SQL execution / schema cache reload or if invoked without `{ p_payload }`. Restricted execution to `authenticated` (`auth.uid()` required), hardened `checkoutService.js` (`p_payload: payload ?? {}` + error sanitization), and added double-submit & auth guards in `CheckoutPage.jsx`.

## 2026-12-07 — Razorpay Test Mode Checkout Not Opening
- **Root Causes:**
  1. `CheckoutPage.jsx` initialized `paymentMethod` before `StoreConfigContext` finished loading `get_public_store_config()`, leaving `paymentMethod` stuck on `'pending_payment'` even when `razorpay_enabled` is `true`. Fixed with a `useEffect` sync + explicit key/order_id validation.
  2. `checkoutService.js` did not parse `error.context.json()` on Edge Function non-2xx responses; added `extractFunctionError()`.
  3. Live Supabase probe confirmed `razorpay_enabled = false` in `business_settings`, `VITE_RAZORPAY_KEY_ID` missing from `client/.env`, and `/functions/v1/create-razorpay-order` returning `404 NOT_FOUND` (not yet deployed).
