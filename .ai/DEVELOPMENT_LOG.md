# Development Log

## 2026-12-03 — Sessions 1–4
- Reference inspection, initial Phase 1 Admin Panel, `.env` connection, anonymous RLS verification.

## 2026-12-04 — Session 5 (Client & Server Reorganization)
- Reorganized repository into `client/` and `server/`, extracted `client/src/routes/AdminRoutes.jsx`, documented `server/utils/ADMIN_PROVISIONING.md`, and fixed `prevent_non_admin_role_escalation()` for Supabase SQL Editor.

## 2026-12-04 — Session 6 (STEP 5 Full Phase 1 Admin & Database Upgrade)
- Upgraded `database_setup.sql` into 18 numbered sections (28 tables + non-destructive `ALTER TABLE` upgrades): added `staff_records`, `tax_rules`, `suppliers`, `supplier_purchases`, `stock_movements`, `banners`, `shipping_settings`, `admin_notifications`, `activity_logs`, `categories.parent_id`, product MRP/discount/stock columns, `adjust_product_stock()` RPC, `banner-images` bucket, and Section 18 verification queries. (Not executed against live Supabase per manual-execution rule.)
- Implemented 6 new client service modules (`activityService`, `inventoryService`, `supplierService`, `taxService`, `bannerService`, `staffService`) and 6 new admin pages (`InventoryPage`, `SuppliersPage`, `TaxesPage`, `BannersPage`, `StaffPage`, `ActivityLogsPage`).
- Enhanced `DashboardPage`, `ProductsPage`, `CategoriesPage`, `OffersCouponsPage`, `OrdersPage`, `SettingsPage` (3 tabs incl. Shipping & My Admin Profile), `AdminLayout` (grouped nav + live notification bell), `AdminRoutes`, `AuthContext`, and `validators.js`.
- Verified `npm --prefix client run lint` (0 errors), `npm --prefix client test` (4 files, 16 tests passed), and `npm --prefix client run build` (succeeded in 12.07s).
- Added lightweight dependency-free root `package.json` delegator so running `npm install` / `npm run dev` / `npm test` from VS Code's workspace root delegates cleanly to `client/` without creating root `node_modules/`.
- **Category & Subcategory Integration Fix:**
  - Updated `database_setup.sql`: ensured `categories_parent_id_fkey`, `products_category_id_fkey`, `products_subcategory_id_fkey`, `products_tax_rule_id_fkey` constraints in Section 12, added `validate_product_category_hierarchy()` trigger on `products`, and added `NOTIFY pgrst, 'reload schema';` in Section 18.
  - Updated `client/src/services/productService.js`: fixed PostgREST embedded relation syntax to `categories:categories!products_category_id_fkey`, `subcategories:categories!products_subcategory_id_fkey`, `tax_rules:tax_rules!products_tax_rule_id_fkey`, added category+subcategory OR filtering, and enforced `subcategory.parent_id === category_id` validation in `saveProduct`.
  - Updated `client/src/services/categoryService.js` (`listActiveMainCategories`, `listActiveSubcategories`) and `client/src/pages/admin/ProductsPage.jsx` (dependent Category -> Subcategory dropdowns, disabled subcategory until main category chosen, clears subcategory on category change, loads saved category/subcategory on edit).
  - Added `client/src/tests/productsCategory.test.jsx`.

## 2026-12-04 — Dashboard route mount
- `client/src/main.jsx` was rendering a stale `App.jsx` that omitted Inventory, Suppliers, Banners, Staff, Tax & GST, and Activity. Those sidebar links never opened a page.
- `App.jsx` now renders the existing `AdminRoutes` component. `DashboardPage` at `/admin` is unchanged and still loads live Supabase summary data.
- Added `client/src/tests/dashboardRoute.test.jsx`.

## 2026-12-05 — Phase 3: Staff Panel & RBAC Management System
- Extended `database_setup.sql` with `role_permissions`, `staff_tasks`, `staff_notifications`, `order_support_notes`, `staff_code`, `revoked_permissions`, `orders.assigned_delivery_staff_id`, `is_staff_or_admin()`, `has_permission()`, `get_my_staff_context()`, `prevent_self_staff_escalation()`, `assign_delivery_staff()`, `record_delivery_attempt()`, updated `adjust_product_stock()` / `transition_order_status()`, and Section 15C RLS policies.
- Added `server/supabase/functions/manage-staff/index.ts` for Admin-only Auth invites, deactivation/reactivation, and safe deletion/revocation.
- Added `client/src/utils/rbac.js`, `client/src/components/admin/PermissionMatrix.jsx`, upgraded `StaffPage.jsx` / `AdminLayout.jsx` / `AdminRoutes.jsx`, and built the separate `/staff/*` Staff Panel (`StaffLoginPage`, `StaffRoute`, `StaffLayout`, `StaffDashboardPage`, `StaffOrdersPage`, `StaffKitchenPage`, `StaffDeliveryPage`, `StaffOperationsPages`, `StaffRoutes.jsx`).
- Verified `eslint .`, `vitest run` (`11` test files, `36` tests), and `vite build`.

## 2026-12-05 — Staff Self-Service Password Setup & Invitation Tracking
- Added `invitation_status` (`invitation_sent`, `pending_activation`, `activated`, `expired`, `invitation_failed`), `invitation_expires_at`, `activated_at`, and `mark_my_staff_activated()` RPC in `database_setup.sql`.
- Updated `server/supabase/functions/manage-staff/index.ts` with duplicate email checks, `redirectTo` (`/staff/setup-password`), and `resend_invite`, plus documented the Scoopy Bliss invite email template in `server/supabase/functions/README.md`.
- Added `client/src/pages/staff/StaffSetupPasswordPage.jsx` (`/staff/setup-password`) and `Invitation Status` + `Resend` button in `StaffPage.jsx` (with zero admin password fields).

## 2026-12-05 — Add Staff Initial Password Provisioning (Without Edge Function)
- Added `createEphemeralAuthClient()` in `client/src/lib/supabase.js` and `admin_provision_staff_record()` RPC in `database_setup.sql` so Admins can create staff accounts with an initial password directly via Supabase Auth without signing out or storing passwords in DB tables.

## 2026-12-07 — Phase 4: Razorpay, GST, Invoices, Shipping & Production Config
- Extended `database_setup.sql` with `razorpay_webhook_events`, `invoices`, Phase 4 `orders`/`payments`/`shipping_settings`/`business_settings` columns, `generate_order_invoice()`, `confirm_paid_order()` (atomic single inventory deduction), `mark_cod_collected()`, and Section 15D RLS policies.
- Added Edge Functions in `server/supabase/functions/`: `_shared/cors.ts`, `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, and `refund-razorpay-payment`.
- Added `client/src/utils/appUrl.js`, `InvoiceModal.jsx`, `PaymentsPage.jsx`, upgraded `SettingsPage.jsx` (sections A–F), integrated Razorpay Checkout + retry + invoice download in `CheckoutPage.jsx`, `OrderConfirmationPage.jsx`, and `AccountOrdersPage.jsx`.

## 2026-12-07 — Checkout RPC Fix (`gen_random_bytes` & `place_customer_order`)
- Updated `place_customer_order(p_payload jsonb)` in `database_setup.sql` to `SET search_path = public, extensions`, enforce `auth.uid() IS NOT NULL`, and restrict `EXECUTE` to `authenticated`.
- Hardened `client/src/services/storefront/checkoutService.js` and `client/src/pages/storefront/CheckoutPage.jsx`; added `client/src/tests/checkoutService.test.js`.
