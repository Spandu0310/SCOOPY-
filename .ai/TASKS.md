# Tasks & Checklist — Phase 1 (STEP 5)

**Last updated:** 2026-12-04

## Completed in Code & SQL
- [x] **Step 1–2 (Inspection & Plan):** Inspected `ref/`, `.ai/`, `client/`, `server/`, and `database_setup.sql`; mapped all STEP 5 gaps.
- [x] **Step 3 (`database_setup.sql`):** Consolidated 18-section schema (28 tables, non-destructive `ALTER TABLE` upgrades, `adjust_product_stock()` & `transition_order_status()` RPCs, `security_invoker` views, RLS, 5 Storage buckets, controlled dev seeds, Section 18 verification queries).
- [x] **Step 4–5 (`client/` & `server/`):** Preserved `client/` and `server/` architecture; added `BANNER_IMAGES` bucket config and `server/` documentation updates.
- [x] **Step 6–12 (All 18 Admin Requirements):** Implemented Admin Auth + Profile, Dashboard (low/out-of-stock + recent activity), Products (MRP/discount/subcategories/stock/image order), Categories & Subcategories, Variants & Customizations, Suppliers & Purchases, Inventory & Stock Movements, GST & Tax Rules, Coupons (max cap) & Promotions (incl. BOGO), Banners, Orders & Customers, Staff Records (admin-only), Shipping & Business/Website Settings, Live Notifications & Activity Logs.
- [x] **Step 13–14 (Docs & Local Verification):** Updated `.ai/` docs; verified `npm --prefix client run lint`, `npm --prefix client test`, and `npm --prefix client run build`.
- [x] **Products Category/Subcategory Fix:** Fixed `database_setup.sql` explicit FK constraints + `validate_product_category_hierarchy()` + `NOTIFY pgrst, 'reload schema';`, fixed `productService.js` PostgREST relationship disambiguation, implemented dependent Category/Subcategory dropdowns in `ProductsPage.jsx`, and added `productsCategory.test.jsx`.

## Pending Manual Execution & Live Verification
- [ ] User executes the updated `database_setup.sql` manually in **Supabase SQL Editor** and runs Section 18 verification queries.
- [ ] User provisions/confirms their admin user in Supabase Auth + `public.profiles` (`role = 'admin', is_active = true`).
- [ ] Live browser walkthrough at `/admin/login` testing authenticated CRUD, stock adjustments, Storage uploads across all 5 buckets, and activity logs.
