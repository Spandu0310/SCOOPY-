# Deployment & Setup Guide

**Last updated:** 2026-12-04

## 1. Client Environment (`client/.env.example`)
- `VITE_SUPABASE_URL=https://your-project-ref.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key`
- `VITE_APP_URL=https://your-production-domain.vercel.app`

> **Security Rule:** Never put `SUPABASE_SERVICE_ROLE_KEY` in `client/.env` or `client/src/`.

## 2. Database Setup (`database_setup.sql`)
1. Open the target Supabase Project -> **SQL Editor**.
2. Review root `database_setup.sql` carefully and execute it manually.
3. Confirm all 35 tables (`profiles` through `order_support_notes`), views, RPCs (`get_public_store_config`, `validate_coupon_for_cart`, `ensure_my_customer_record`, `place_customer_order`, `track_guest_order`, `subscribe_newsletter`, `adjust_product_stock`, `transition_order_status`, `get_my_staff_context`, `assign_delivery_staff`, `record_delivery_attempt`, `mark_my_staff_activated`, `admin_provision_staff_record`), RLS policies, and 5 Storage buckets (`product-images`, `category-images`, `promotional-images`, `banner-images`, `brand-logo`) are created.

## 3. Secure Administrator Provisioning
Follow `server/utils/ADMIN_PROVISIONING.md`:
1. Create the admin user in **Supabase Dashboard -> Authentication -> Users**.
2. Assign `role = 'admin', is_active = true` in `public.profiles` via the SQL Editor.

## 4. Client Build & Hosting
- Build directory: `client/`
- Install: `npm --prefix client install`
- Dev server: `npm --prefix client run dev`
- Production build: `npm --prefix client run build` (outputs to `client/dist/`)
- Hosting root directory (e.g., Vercel): set Root Directory to `client`.
