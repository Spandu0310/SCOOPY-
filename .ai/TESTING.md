# Testing & Acceptance Criteria — Phase 1

**Last updated:** 2026-12-04

## 1. Executed Local Verification Log (Observed After Final Edit)
| Date | Scope | Command | Outcome |
| --- | --- | --- | --- |
| 2026-12-04 | Client ESLint | `npm --prefix d:\SCOOPY\client run lint` | **Passed** (`0` errors, `0` warnings) |
| 2026-12-04 | Client Unit & Component Tests | `npm --prefix d:\SCOOPY\client test` | **Passed** (`5` test files, `18` tests passed, including `productsCategory.test.jsx`) |
| 2026-12-04 | Client Production Build | `npm --prefix d:\SCOOPY\client run build` | **Passed** (`vite build` succeeded in `11.66s`; `client/dist/` emitted) |

## 2. Pending Manual SQL Execution & Live Verification
- User must execute the updated `database_setup.sql` manually in **Supabase SQL Editor** (includes `products_subcategory_id_fkey`, `products_tax_rule_id_fkey`, `validate_product_category_hierarchy()`, and `NOTIFY pgrst, 'reload schema';`).
- Live browser verification of Products CRUD, dependent Category/Subcategory dropdowns, and Category filtering against Supabase is pending manual SQL execution.
