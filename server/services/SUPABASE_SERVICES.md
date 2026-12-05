# Supabase Services (`server/services/`)

Backend capabilities defined in `../../database_setup.sql` and consumed by `client/src/services/`:

1. **Supabase Auth:** Email/password authentication verified against `public.profiles` (`role = 'admin', is_active = true`).
2. **PostgreSQL Tables & Views:** 28 tables covering Identity/Staff, Catalogue/Variants/Customizations, Suppliers/Inventory, Tax/GST, Coupons/Promotions/Banners, Orders/Customers/Payments, Shipping/Business Settings, Notifications & Activity Logs, plus `admin_dashboard_summary` and `admin_product_performance` views.
3. **RPC Functions:**
   - `adjust_product_stock(p_product_id, p_quantity_delta, p_movement_type, p_reason, p_note)`
   - `transition_order_status(p_order_id, p_to_status, p_note)`
4. **Supabase Storage Buckets (5 MB max):**
   - `product-images`, `category-images`, `promotional-images`, `banner-images` (`image/jpeg`, `image/png`, `image/webp`)
   - `brand-logo` (`image/jpeg`, `image/png`, `image/webp`, `image/svg+xml`)
