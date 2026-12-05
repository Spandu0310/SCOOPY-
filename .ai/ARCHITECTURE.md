# System Architecture — Scoopy Bliss (Phase 1 Admin & Supabase)

**Last updated:** 2026-12-04

## 1. Repository Separation (`client/` & `server/`)
- **`client/`**: React + Vite + JavaScript + Tailwind CSS Admin Panel (`src/routes/AdminRoutes.jsx`, `src/layouts/AdminLayout.jsx`, 17 pages in `src/pages/admin/`, 17 Supabase services in `src/services/`, `src/context/AuthContext.jsx`, `src/context/ToastContext.jsx`, `src/components/ui/*`, `src/components/admin/*`, `src/utils/*`).
- **`server/`**: Supabase backend organization (`supabase/`, `supabase/functions/`, `services/`, `security/`, `database/`, `utils/`, `README.md`). Zero Node.js/Express server.
- **`database_setup.sql` (root)**: Single 18-section consolidated PostgreSQL setup script (28 tables, RPCs, views, triggers, RLS, 5 Storage buckets, controlled dev seed data, and Section 18 verification queries).

## 2. Admin Modules Implemented
- Auth & Profile Management (`AdminLoginPage`, `AdminRoute`, `AuthContext`, `SettingsPage` My Admin Profile tab)
- Dashboard & Reports (`DashboardPage`, `ReportsPage`)
- Catalogue & Pricing (`CategoriesPage` with subcategories, `ProductsPage` with explicit PostgREST FK disambiguation `categories!products_category_id_fkey` / `categories!products_subcategory_id_fkey` and dependent Category/Subcategory dropdowns, `FlavoursSizesPage`, `CustomizationsPage`)
- Operations & Inventory (`InventoryPage` with `adjust_product_stock` RPC & `stock_movements`, `SuppliersPage` with purchases, `OrdersPage` with snapshots & `transition_order_status` RPC, `CustomersPage`)
- Marketing (`OffersCouponsPage` with max discount cap & BOGO promotions, `BannersPage`)
- Administration (`StaffPage` admin-side records/permissions only, `TaxesPage` configurable GST rules, `ActivityLogsPage` + Header live `admin_notifications` bell, `SettingsPage` Business/Website & Shipping Settings)
