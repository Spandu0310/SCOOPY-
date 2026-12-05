# Database Schema — Scoopy Bliss (`database_setup.sql`)

**Last updated:** 2026-12-04  
**Engine:** Supabase PostgreSQL  
**Setup File:** Single consolidated 18-section SQL file `database_setup.sql` at repository root (do NOT execute automatically; user executes manually in Supabase SQL Editor).

## Tables (28 Normalized Tables)
1. **Identity & Admin Staff Records:** `profiles`, `staff_records`
2. **Tax & GST:** `tax_rules` (CGST/SGST/IGST, inclusive/exclusive, effective dates; unconfirmed values left unset)
3. **Catalogue & Variants:** `categories` (with `parent_id` FK `categories_parent_id_fkey` for subcategories), `products` (`category_id` FK `products_category_id_fkey` NOT NULL, optional `subcategory_id` FK `products_subcategory_id_fkey`, `tax_rule_id` FK `products_tax_rule_id_fkey`, trigger `validate_product_category_hierarchy()` ensuring `subcategory.parent_id = product.category_id`), `product_images`, `flavours`, `sizes`, `product_variants`
4. **Customizations:** `customization_groups`, `customization_options`, `product_customization_groups`
5. **Suppliers & Inventory:** `suppliers`, `supplier_purchases`, `stock_movements`
6. **Marketing:** `coupons` (with `max_discount_amount`), `promotions` (`banner`, `combo_offer`, `seasonal`, `bogo`), `banners`
7. **Orders & Customers:** `customers`, `customer_addresses`, `orders` (with `tax_amount`, `tax_snapshot`), `order_items` (`ON DELETE RESTRICT` + price/discount/tax/customization snapshots), `order_status_history`, `payments`
8. **Settings, Alerts & Logs:** `shipping_settings`, `business_settings`, `admin_notifications`, `activity_logs`

## Key Functions, Triggers & Views
- `is_admin()`, `prevent_non_admin_role_escalation()`, `handle_new_user()`, `set_updated_at()`, `normalize_coupon_code()`
- `adjust_product_stock(p_product_id, p_quantity_delta, p_movement_type, p_reason, p_note)` — atomic stock update, movement log, activity log, and low/out-of-stock notification generation
- `transition_order_status(p_order_id, p_to_status, p_note)` — controlled transition + `order_status_history` + `activity_logs`
- `admin_dashboard_summary` & `admin_product_performance` (`WITH (security_invoker = true)`)

## Storage Buckets (5 Buckets, 5 MB max)
`product-images`, `category-images`, `promotional-images`, `banner-images`, `brand-logo` (public read, `public.is_admin()` write/update/delete).
