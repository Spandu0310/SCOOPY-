# Database Notes (`server/database/`)

**Single Primary Setup Script:** `../../database_setup.sql` (organized into numbered Sections 1–18).

- Apply `database_setup.sql` manually in the Supabase Dashboard **SQL Editor** after review.
- Non-destructive `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, and `ON CONFLICT DO NOTHING` ensure existing Phase 1 data is preserved.
- **Category & Subcategory Hierarchy:** `categories.parent_id` (`categories_parent_id_fkey`) supports optional subcategories. `products` references both `category_id` (`products_category_id_fkey`) and optional `subcategory_id` (`products_subcategory_id_fkey`), enforced by trigger `validate_product_category_hierarchy()` so a product's subcategory always belongs to its selected main category. PostgREST schema reload (`NOTIFY pgrst, 'reload schema';`) is included at the end of `database_setup.sql`.
- **Historical Integrity:** `order_items.product_id` and `order_items.variant_id` use `ON DELETE RESTRICT` plus immutable snapshot columns (`product_name_snapshot`, `sku_snapshot`, `variant_snapshot`, `customizations_snapshot`, `unit_price`, `discount_amount_snapshot`, `tax_rate_snapshot`, `tax_amount_snapshot`, `line_total`).
- **Atomic Stock Updates:** `adjust_product_stock()` locks the product row `FOR UPDATE`, prevents negative inventory, updates availability status, writes `stock_movements` & `activity_logs`, and raises `admin_notifications` for low/out-of-stock levels.
- **Valid Sales Rule:** Revenue and product performance metrics count only orders where `payment_status = 'paid' AND status NOT IN ('Cancelled', 'Refunded')`.
