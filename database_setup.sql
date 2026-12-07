-- =============================================================================
-- SCOOPY BLISS — CONSOLIDATED PHASE 1–4 DATABASE SETUP (Supabase PostgreSQL)
-- =============================================================================
-- Brand: Scoopy Bliss | Tagline: Every Scoop, A Little Happiness!
--
-- MANUAL EXECUTION NOTES:
--   1. Review this entire script before running.
--   2. Execute manually in Supabase Dashboard -> SQL Editor.
--   3. Non-destructive design: uses IF NOT EXISTS, ADD COLUMN IF NOT EXISTS,
--      and ON CONFLICT DO NOTHING so existing tables and data are preserved.
--   4. After running, provision the first Administrator securely via
--      Supabase Auth -> Users + server/utils/ADMIN_PROVISIONING.md.
-- =============================================================================


-- =============================================================================
-- SECTION 1: REQUIRED EXTENSIONS
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- =============================================================================
-- SECTION 2: CORE UTILITY FUNCTIONS (TRIGGERS & NORMALIZERS)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.normalize_coupon_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.code = upper(trim(NEW.code));
  RETURN NEW;
END;
$$;


-- =============================================================================
-- SECTION 3: IDENTITY, ADMIN PROFILES & ADMIN-MANAGED STAFF RECORDS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text UNIQUE,
  phone text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.profiles IS
  'User profiles linked 1:1 to auth.users. Passwords are managed exclusively by Supabase Auth.';

-- Admin-side staff directory & permission matrix (Phase 1 admin management only;
-- separate staff login dashboard is excluded from Phase 1).
CREATE TABLE IF NOT EXISTS public.staff_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  assigned_role text NOT NULL DEFAULT 'order_staff'
    CHECK (assigned_role IN ('admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff')),
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.staff_records IS
  'Admin-managed staff directory and role permissions foundation for operational workflows.';


-- =============================================================================
-- SECTION 4: GST & TAX CONFIGURATION
-- =============================================================================
-- Unconfirmed GSTIN and tax percentages must remain unset / configurable.

CREATE TABLE IF NOT EXISTS public.tax_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  hsn_sac_code text,
  cgst_rate numeric(5, 2) NOT NULL DEFAULT 0 CHECK (cgst_rate >= 0 AND cgst_rate <= 100),
  sgst_rate numeric(5, 2) NOT NULL DEFAULT 0 CHECK (sgst_rate >= 0 AND sgst_rate <= 100),
  igst_rate numeric(5, 2) NOT NULL DEFAULT 0 CHECK (igst_rate >= 0 AND igst_rate <= 100),
  is_tax_inclusive boolean NOT NULL DEFAULT true,
  effective_from date,
  effective_to date,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_tax_effective_dates CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from)
);


-- =============================================================================
-- SECTION 5: CATEGORIES & SUBCATEGORIES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  image_url text,
  image_path text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_category_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);


-- =============================================================================
-- SECTION 6: PRODUCTS, IMAGES, FLAVOURS, SIZES & VARIANTS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  subcategory_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  tax_rule_id uuid REFERENCES public.tax_rules(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sku text UNIQUE,
  description text,
  mrp numeric(12, 2) CHECK (mrp IS NULL OR mrp >= 0),
  base_price numeric(12, 2) NOT NULL CHECK (base_price >= 0),
  sale_price numeric(12, 2) CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price <= base_price)),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  discount_percent numeric(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  min_stock_level integer NOT NULL DEFAULT 5 CHECK (min_stock_level >= 0),
  track_inventory boolean NOT NULL DEFAULT true,
  availability_status text NOT NULL DEFAULT 'in_stock'
    CHECK (availability_status IN ('in_stock', 'low_stock', 'out_of_stock', 'discontinued')),
  is_active boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON COLUMN public.products.is_seed_data IS
  'TRUE for clearly labelled development seed rows; replace with verified Scoopy Bliss catalogue before launch.';

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  image_url text NOT NULL,
  alt_text text,
  display_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.flavours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category_scope text NOT NULL DEFAULT 'general'
    CHECK (category_scope IN ('general', 'ice_cream', 'cake', 'sundae', 'milkshake', 'waffle', 'brownie')),
  is_active boolean NOT NULL DEFAULT true,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  flavour_id uuid REFERENCES public.flavours(id) ON DELETE RESTRICT,
  size_id uuid REFERENCES public.sizes(id) ON DELETE RESTRICT,
  variant_label text NOT NULL,
  sku text UNIQUE,
  price_difference numeric(12, 2) NOT NULL DEFAULT 0,
  is_available boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_product_variant_combo UNIQUE NULLS NOT DISTINCT (product_id, flavour_id, size_id),
  CONSTRAINT chk_variant_has_option CHECK (flavour_id IS NOT NULL OR size_id IS NOT NULL OR length(trim(variant_label)) > 0)
);


-- =============================================================================
-- SECTION 7: CUSTOMIZATION GROUPS, OPTIONS & PRODUCT ASSIGNMENTS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.customization_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  selection_type text NOT NULL CHECK (selection_type IN ('single', 'multiple', 'text')),
  is_required boolean NOT NULL DEFAULT false,
  min_selections integer NOT NULL DEFAULT 0 CHECK (min_selections >= 0),
  max_selections integer NOT NULL DEFAULT 1 CHECK (max_selections >= 1),
  is_active boolean NOT NULL DEFAULT true,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_customization_selection_bounds CHECK (min_selections <= max_selections)
);

CREATE TABLE IF NOT EXISTS public.customization_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.customization_groups(id) ON DELETE CASCADE,
  name text NOT NULL,
  additional_charge numeric(12, 2) NOT NULL DEFAULT 0 CHECK (additional_charge >= 0),
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  is_seed_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_customization_option_name UNIQUE (group_id, name)
);

CREATE TABLE IF NOT EXISTS public.product_customization_groups (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  group_id uuid NOT NULL REFERENCES public.customization_groups(id) ON DELETE CASCADE,
  display_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, group_id)
);


-- =============================================================================
-- SECTION 8: SUPPLIERS, PURCHASES & INVENTORY STOCK MOVEMENTS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_person text,
  phone text,
  email text,
  address text,
  supply_category text NOT NULL DEFAULT 'ingredients'
    CHECK (supply_category IN ('ingredients', 'dairy', 'packaging', 'bakery', 'equipment', 'other')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.supplier_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  reference_number text,
  item_summary text NOT NULL,
  total_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  purchased_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('restock', 'adjustment', 'sale', 'damage', 'return')),
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  previous_quantity integer NOT NULL CHECK (previous_quantity >= 0),
  new_quantity integer NOT NULL CHECK (new_quantity >= 0),
  reason text NOT NULL,
  reference_note text,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 9: COUPONS, PROMOTIONS & BANNERS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric(12, 2) NOT NULL CHECK (discount_value > 0),
  max_discount_amount numeric(12, 2) CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),
  min_order_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_coupon_percentage_max CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CONSTRAINT chk_coupon_dates CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  promotion_type text NOT NULL DEFAULT 'banner'
    CHECK (promotion_type IN ('banner', 'combo_offer', 'seasonal', 'bogo')),
  description text,
  badge_text text,
  image_url text,
  image_path text,
  discount_summary text,
  starts_at timestamptz,
  expires_at timestamptz,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_promotion_dates CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  description text,
  image_url text,
  image_path text,
  link_url text,
  placement text NOT NULL DEFAULT 'hero'
    CHECK (placement IN ('announcement', 'hero', 'promo_strip', 'category_feature', 'footer_cta')),
  display_order integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_banner_dates CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);


-- =============================================================================
-- SECTION 10: CUSTOMERS, ORDERS, IMMUTABLE SNAPSHOTS & PAYMENTS FOUNDATION
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text,
  phone text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label text,
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  landmark text,
  city text NOT NULL,
  state text NOT NULL DEFAULT 'Karnataka',
  pincode text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name_snapshot text NOT NULL,
  customer_email_snapshot text,
  customer_phone_snapshot text,
  delivery_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'Order Placed'
    CHECK (status IN (
      'Order Placed',
      'Order Confirmed',
      'Preparing',
      'Ready for Delivery',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Refunded'
    )),
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'cod_pending')),
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code_snapshot text,
  subtotal_amount numeric(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  delivery_fee numeric(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  tax_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  notes text,
  placed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_name_snapshot text NOT NULL,
  sku_snapshot text,
  variant_snapshot text,
  customizations_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  customization_total numeric(12, 2) NOT NULL DEFAULT 0 CHECK (customization_total >= 0),
  discount_amount_snapshot numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount_snapshot >= 0),
  tax_rate_snapshot numeric(5, 2) NOT NULL DEFAULT 0 CHECK (tax_rate_snapshot >= 0),
  tax_amount_snapshot numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount_snapshot >= 0),
  line_total numeric(12, 2) NOT NULL CHECK (line_total >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL
    CHECK (to_status IN (
      'Order Placed',
      'Order Confirmed',
      'Preparing',
      'Ready for Delivery',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Refunded'
    )),
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_by_name text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method text,
  provider text,
  provider_reference text,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Phase 2 Customer Storefront Engagement Tables
CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_wishlist_customer_product UNIQUE (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text,
  comment text,
  is_verified_purchase boolean NOT NULL DEFAULT false,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_review_customer_product UNIQUE (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 11: SHIPPING SETTINGS, BUSINESS SETTINGS, NOTIFICATIONS & LOGS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text NOT NULL UNIQUE DEFAULT 'primary',
  delivery_fee numeric(12, 2) CHECK (delivery_fee IS NULL OR delivery_fee >= 0),
  free_delivery_threshold numeric(12, 2) CHECK (free_delivery_threshold IS NULL OR free_delivery_threshold >= 0),
  coverage_area text,
  delivery_notes text,
  is_delivery_enabled boolean NOT NULL DEFAULT false,
  is_pickup_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text NOT NULL UNIQUE DEFAULT 'primary',
  business_name text NOT NULL DEFAULT 'Scoopy Bliss',
  tagline text NOT NULL DEFAULT 'Every Scoop, A Little Happiness!',
  website_title text NOT NULL DEFAULT 'Scoopy Bliss — Ice Creams & Desserts',
  logo_url text,
  logo_path text,
  contact_email text,
  contact_phone text,
  gstin text,
  support_hours text,
  currency text NOT NULL DEFAULT 'INR',
  operating_country text NOT NULL DEFAULT 'India',
  operating_state text NOT NULL DEFAULT 'Karnataka',
  operating_city text,
  store_address text,
  store_description text,
  default_tax_rule_id uuid REFERENCES public.tax_rules(id) ON DELETE SET NULL,
  shipping_setting_id uuid REFERENCES public.shipping_settings(id) ON DELETE SET NULL,
  is_open_for_orders boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL DEFAULT 'system' CHECK (type IN ('low_stock', 'out_of_stock', 'system', 'order')),
  title text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error')),
  related_entity_type text,
  related_entity_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  entity_label text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 12: NON-DESTRUCTIVE UPGRADE COLUMNS (EXISTING DB COMPATIBILITY)
-- =============================================================================
-- Ensures existing databases running an earlier Phase 1 schema receive new
-- columns safely without dropping tables or losing data.

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS parent_id uuid;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'categories_parent_id_fkey') THEN
    ALTER TABLE public.categories
      ADD CONSTRAINT categories_parent_id_fkey
      FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS subcategory_id uuid;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_category_id_fkey') THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_category_id_fkey
      FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_subcategory_id_fkey') THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_subcategory_id_fkey
      FOREIGN KEY (subcategory_id) REFERENCES public.categories(id) ON DELETE SET NULL;
  END IF;
END $$;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tax_rule_id uuid;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_tax_rule_id_fkey') THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_tax_rule_id_fkey
      FOREIGN KEY (tax_rule_id) REFERENCES public.tax_rules(id) ON DELETE SET NULL;
  END IF;
END $$;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS mrp numeric(12, 2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS discount_amount numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS discount_percent numeric(5, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_quantity integer NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS min_stock_level integer NOT NULL DEFAULT 5;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS track_inventory boolean NOT NULL DEFAULT true;

ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS max_discount_amount numeric(12, 2);

ALTER TABLE public.promotions DROP CONSTRAINT IF EXISTS promotions_promotion_type_check;
ALTER TABLE public.promotions ADD CONSTRAINT promotions_promotion_type_check
  CHECK (promotion_type IN ('banner', 'combo_offer', 'seasonal', 'bogo'));

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tax_amount numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tax_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS discount_amount_snapshot numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS tax_rate_snapshot numeric(5, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS tax_amount_snapshot numeric(12, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS website_title text NOT NULL DEFAULT 'Scoopy Bliss — Ice Creams & Desserts';
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS gstin text;
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS support_hours text;
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS default_tax_rule_id uuid REFERENCES public.tax_rules(id) ON DELETE SET NULL;
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS shipping_setting_id uuid REFERENCES public.shipping_settings(id) ON DELETE SET NULL;
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS cod_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.business_settings ADD COLUMN IF NOT EXISTS newsletter_enabled boolean NOT NULL DEFAULT false;

-- Phase 2 additive columns
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS short_description text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS ingredients text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS allergens text;

ALTER TABLE public.product_variants ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE public.customer_addresses ADD COLUMN IF NOT EXISTS delivery_instructions text;

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS idempotency_key text UNIQUE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tracking_token text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'pending_payment';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS requested_delivery_date date;

-- Phase 3 Staff Panel & RBAC non-destructive upgrades
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('customer', 'admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff'));

ALTER TABLE public.staff_records
  ADD COLUMN IF NOT EXISTS staff_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS revoked_permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS invited_at timestamptz,
  ADD COLUMN IF NOT EXISTS invitation_status text NOT NULL DEFAULT 'pending_activation'
    CHECK (invitation_status IN ('invitation_sent', 'pending_activation', 'activated', 'expired', 'invitation_failed')),
  ADD COLUMN IF NOT EXISTS invitation_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS activated_at timestamptz;

CREATE SEQUENCE IF NOT EXISTS public.staff_code_seq START 1;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS assigned_delivery_staff_id uuid REFERENCES public.staff_records(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_failure_reason text;

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_name text PRIMARY KEY
    CHECK (role_name IN ('admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff')),
  display_name text NOT NULL,
  description text,
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES public.staff_records(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_staff_id uuid REFERENCES public.staff_records(id) ON DELETE CASCADE,
  recipient_role text CHECK (recipient_role IS NULL OR recipient_role IN ('manager', 'order_staff', 'kitchen_staff', 'delivery_staff')),
  type text NOT NULL DEFAULT 'system',
  title text NOT NULL,
  message text NOT NULL,
  related_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_support_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name text,
  issue_category text NOT NULL DEFAULT 'general',
  note text NOT NULL,
  escalated_to_manager boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_assigned_delivery ON public.orders (assigned_delivery_staff_id, status);
CREATE INDEX IF NOT EXISTS idx_staff_tasks_assignee ON public.staff_tasks (assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_staff_notifications_recipient ON public.staff_notifications (recipient_staff_id, recipient_role, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_support_notes_order ON public.order_support_notes (order_id, created_at DESC);

-- Phase 4 Razorpay, GST, Invoices, Shipping & Business Settings upgrades
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS inventory_deducted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS razorpay_order_id text;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS razorpay_order_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id text,
  ADD COLUMN IF NOT EXISTS razorpay_signature text,
  ADD COLUMN IF NOT EXISTS refund_status text,
  ADD COLUMN IF NOT EXISTS refund_amount numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS failure_reason text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_status_check
  CHECK (status IN ('created', 'pending', 'authorized', 'paid', 'failed', 'cancelled', 'refund_pending', 'partially_refunded', 'refunded', 'cod_pending'));

ALTER TABLE public.shipping_settings
  ADD COLUMN IF NOT EXISTS serviceable_pincodes jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS delivery_zones jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS estimated_delivery_time text,
  ADD COLUMN IF NOT EXISTS delivery_slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS delivery_method text NOT NULL DEFAULT 'insulated_local';

ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS gst_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS gst_registration_status text NOT NULL DEFAULT 'unregistered',
  ADD COLUMN IF NOT EXISTS razorpay_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS razorpay_mode text NOT NULL DEFAULT 'test',
  ADD COLUMN IF NOT EXISTS enabled_payment_methods jsonb NOT NULL DEFAULT '["upi","card","netbanking","wallet"]'::jsonb,
  ADD COLUMN IF NOT EXISTS invoice_prefix text NOT NULL DEFAULT 'SB-INV',
  ADD COLUMN IF NOT EXISTS invoice_next_seq integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS invoice_footer text,
  ADD COLUMN IF NOT EXISTS customer_invoice_download_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_settings jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.razorpay_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL UNIQUE,
  event_type text NOT NULL,
  razorpay_order_id text,
  razorpay_payment_id text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'ignored', 'failed')),
  error_message text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  document_type text NOT NULL DEFAULT 'RETAIL_RECEIPT' CHECK (document_type IN ('TAX_INVOICE', 'RETAIL_RECEIPT')),
  seller_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  customer_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  items_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  tax_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  subtotal_amount numeric(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  delivery_fee numeric(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method text,
  payment_status text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_razorpay_order ON public.payments (razorpay_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_razorpay_payment ON public.payments (razorpay_payment_id);
CREATE INDEX IF NOT EXISTS idx_invoices_customer ON public.invoices (customer_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_events_type ON public.razorpay_webhook_events (event_type, created_at DESC);


-- =============================================================================
-- SECTION 13: INDEXES
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_categories_display_order ON public.categories (display_order, name);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products (category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON public.products (subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_availability_stock ON public.products (availability_status, stock_quantity);
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images (product_id, display_order);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants (product_id, display_order);
CREATE INDEX IF NOT EXISTS idx_customization_options_group ON public.customization_options (group_id, display_order);
CREATE INDEX IF NOT EXISTS idx_suppliers_status ON public.suppliers (status, name);
CREATE INDEX IF NOT EXISTS idx_supplier_purchases_supplier ON public.supplier_purchases (supplier_id, purchased_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON public.stock_movements (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coupons_active_dates ON public.coupons (is_active, starts_at, expires_at);
CREATE INDEX IF NOT EXISTS idx_promotions_active_order ON public.promotions (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_banners_active_order ON public.banners (is_active, placement, display_order);
CREATE INDEX IF NOT EXISTS idx_customers_name_email ON public.customers (full_name, email);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_placed ON public.orders (status, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders (customer_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments (order_id);
CREATE INDEX IF NOT EXISTS idx_staff_records_role ON public.staff_records (assigned_role, is_active);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_unread ON public.admin_notifications (is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wishlists_customer ON public.wishlists (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON public.reviews (product_id, is_approved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON public.reviews (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_idempotency ON public.orders (idempotency_key) WHERE idempotency_key IS NOT NULL;


-- =============================================================================
-- SECTION 14: FUNCTIONS, TRIGGERS & REPORTING VIEWS
-- =============================================================================

-- Active administrator verification helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

-- Prevent client-side privilege escalation while allowing direct SQL Editor / service_role admin setup
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) IN ('postgres', 'service_role', 'supabase_admin')
     OR (
       session_user IN ('postgres', 'supabase_admin')
       AND coalesce(nullif(current_setting('role', true), ''), 'none') = 'none'
     ) THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only an active administrator may modify role or activation status.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Default customer profile creation on auth signup (never grants admin)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role, is_active)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'full_name', ''),
    lower(NEW.email),
    'customer',
    true
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Atomic inventory stock adjustment with movement log & low/out-of-stock notification
CREATE OR REPLACE FUNCTION public.adjust_product_stock(
  p_product_id uuid,
  p_quantity_delta integer,
  p_movement_type text,
  p_reason text,
  p_note text DEFAULT NULL
)
RETURNS public.products
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_prod public.products;
  v_prev integer;
  v_next integer;
  v_next_avail text;
  v_actor_name text;
BEGIN
  IF NOT (public.is_admin() OR public.has_permission('inventory.adjust')) THEN
    RAISE EXCEPTION 'Unauthorized: inventory adjustment permission required.';
  END IF;

  IF p_quantity_delta = 0 THEN
    RAISE EXCEPTION 'Stock adjustment delta cannot be zero.';
  END IF;

  IF nullif(trim(coalesce(p_reason, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Stock adjustment reason is required.';
  END IF;

  SELECT * INTO v_prod
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found.';
  END IF;

  v_prev := v_prod.stock_quantity;
  v_next := v_prev + p_quantity_delta;

  IF v_next < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: resulting quantity (%) cannot be negative.', v_next;
  END IF;

  v_next_avail := CASE
    WHEN v_prod.availability_status = 'discontinued' THEN 'discontinued'
    WHEN v_next = 0 THEN 'out_of_stock'
    WHEN v_next <= v_prod.min_stock_level THEN 'low_stock'
    ELSE 'in_stock'
  END;

  UPDATE public.products
  SET stock_quantity = v_next,
      availability_status = v_next_avail
  WHERE id = p_product_id
  RETURNING * INTO v_prod;

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Administrator')
  INTO v_actor_name
  FROM public.profiles
  WHERE id = auth.uid();

  INSERT INTO public.stock_movements (
    product_id, movement_type, quantity_delta, previous_quantity, new_quantity,
    reason, reference_note, actor_id, actor_name
  )
  VALUES (
    p_product_id, p_movement_type, p_quantity_delta, v_prev, v_next,
    trim(p_reason), nullif(trim(coalesce(p_note, '')), ''), auth.uid(), v_actor_name
  );

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  )
  VALUES (
    auth.uid(), v_actor_name, 'stock_' || p_movement_type, 'product', p_product_id, v_prod.name,
    jsonb_build_object('delta', p_quantity_delta, 'from', v_prev, 'to', v_next, 'reason', trim(p_reason))
  );

  IF v_next = 0 THEN
    INSERT INTO public.admin_notifications (type, title, message, severity, related_entity_type, related_entity_id)
    VALUES (
      'out_of_stock',
      'Product Out of Stock: ' || v_prod.name,
      v_prod.name || ' now has 0 units in stock.',
      'error',
      'product',
      p_product_id
    );
  ELSIF v_next <= v_prod.min_stock_level THEN
    INSERT INTO public.admin_notifications (type, title, message, severity, related_entity_type, related_entity_id)
    VALUES (
      'low_stock',
      'Low Stock Alert: ' || v_prod.name,
      v_prod.name || ' has ' || v_next || ' unit(s) remaining (min level ' || v_prod.min_stock_level || ').',
      'warning',
      'product',
      p_product_id
    );
  END IF;

  RETURN v_prod;
END;
$$;

-- Controlled order status transition RPC with audit trail & activity log
CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id uuid,
  p_to_status text,
  p_note text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_from_status text;
  v_actor_name text;
  v_allowed boolean := false;
BEGIN
  IF NOT (public.is_admin() OR public.is_staff_or_admin()) THEN
    RAISE EXCEPTION 'Unauthorized: staff or administrator role required.';
  END IF;

  IF NOT public.is_admin() THEN
    IF p_to_status IN ('Order Confirmed', 'Preparing', 'Cancelled') AND NOT public.has_permission('orders.confirm') THEN
      RAISE EXCEPTION 'Unauthorized: order confirmation permission required.';
    ELSIF p_to_status = 'Ready for Delivery' AND NOT (public.has_permission('kitchen.update') OR public.has_permission('orders.confirm')) THEN
      RAISE EXCEPTION 'Unauthorized: kitchen preparation permission required.';
    ELSIF p_to_status IN ('Out for Delivery', 'Delivered') AND NOT (public.has_permission('delivery.update') OR public.has_permission('orders.confirm')) THEN
      RAISE EXCEPTION 'Unauthorized: delivery update permission required.';
    ELSIF p_to_status = 'Refunded' THEN
      RAISE EXCEPTION 'Unauthorized: only an administrator may mark orders as Refunded.';
    END IF;
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_from_status := v_order.status;

  IF v_from_status = p_to_status THEN
    RETURN v_order;
  END IF;

  v_allowed := CASE v_from_status
    WHEN 'Order Placed' THEN p_to_status IN ('Order Confirmed', 'Cancelled')
    WHEN 'Order Confirmed' THEN p_to_status IN ('Preparing', 'Cancelled')
    WHEN 'Preparing' THEN p_to_status IN ('Ready for Delivery', 'Cancelled')
    WHEN 'Ready for Delivery' THEN p_to_status IN ('Out for Delivery', 'Cancelled')
    WHEN 'Out for Delivery' THEN p_to_status IN ('Delivered', 'Cancelled')
    WHEN 'Delivered' THEN p_to_status IN ('Refunded')
    WHEN 'Cancelled' THEN p_to_status IN ('Refunded')
    ELSE false
  END;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Invalid order status transition from % to %.', v_from_status, p_to_status;
  END IF;

  UPDATE public.orders
  SET status = p_to_status,
      payment_status = CASE WHEN p_to_status = 'Refunded' THEN 'refunded' ELSE payment_status END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Administrator')
  INTO v_actor_name
  FROM public.profiles
  WHERE id = auth.uid();

  INSERT INTO public.order_status_history (
    order_id, from_status, to_status, changed_by, changed_by_name, note
  )
  VALUES (
    p_order_id, v_from_status, p_to_status, auth.uid(), v_actor_name, p_note
  );

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  )
  VALUES (
    auth.uid(), v_actor_name, 'order_status_updated', 'order', p_order_id, v_order.order_number,
    jsonb_build_object('from', v_from_status, 'to', p_to_status, 'note', p_note)
  );

  IF p_to_status = 'Preparing' THEN
    INSERT INTO public.staff_notifications (recipient_role, type, title, message, related_order_id)
    VALUES ('kitchen_staff', 'kitchen', 'Order Ready for Prep: ' || v_order.order_number, 'Order ' || v_order.order_number || ' moved to Preparing.', p_order_id);
  ELSIF p_to_status = 'Ready for Delivery' THEN
    INSERT INTO public.staff_notifications (recipient_role, type, title, message, related_order_id)
    VALUES ('order_staff', 'order', 'Preparation Complete: ' || v_order.order_number, 'Order ' || v_order.order_number || ' is Ready for Delivery.', p_order_id);
  END IF;

  RETURN v_order;
END;
$$;

-- Ensure product subcategory (if set) actually belongs to the selected main category
CREATE OR REPLACE FUNCTION public.validate_product_category_hierarchy()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_sub_parent uuid;
BEGIN
  IF NEW.subcategory_id IS NOT NULL THEN
    IF NEW.subcategory_id = NEW.category_id THEN
      RAISE EXCEPTION 'Subcategory cannot be the same as the main category.';
    END IF;

    SELECT parent_id INTO v_sub_parent
    FROM public.categories
    WHERE id = NEW.subcategory_id;

    IF NOT FOUND OR v_sub_parent IS DISTINCT FROM NEW.category_id THEN
      RAISE EXCEPTION 'Selected subcategory does not belong to the chosen main category.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Keep availability_status synchronized with stock_quantity when track_inventory is enabled
CREATE OR REPLACE FUNCTION public.sync_product_availability_from_stock()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.availability_status <> 'discontinued' AND coalesce(NEW.track_inventory, true) THEN
    IF coalesce(NEW.stock_quantity, 0) <= 0 THEN
      NEW.availability_status := 'out_of_stock';
    ELSIF coalesce(NEW.stock_quantity, 0) <= coalesce(NEW.min_stock_level, 5) THEN
      NEW.availability_status := 'low_stock';
    ELSE
      NEW.availability_status := 'in_stock';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Prevent non-admin customers from self-approving reviews or spoofing verified purchases
CREATE OR REPLACE FUNCTION public.prevent_review_self_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_verified boolean := false;
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_approved := false;
    ELSE
      NEW.is_approved := OLD.is_approved;
    END IF;

    SELECT EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.customer_id = NEW.customer_id
        AND oi.product_id = NEW.product_id
        AND o.status = 'Delivered'
    ) INTO v_verified;

    NEW.is_verified_purchase := v_verified;
  END IF;

  RETURN NEW;
END;
$$;

-- Public storefront configuration (exposes safe non-secret store & shipping config)
CREATE OR REPLACE FUNCTION public.get_public_store_config()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bs public.business_settings;
  v_ss public.shipping_settings;
  v_tax public.tax_rules;
BEGIN
  SELECT * INTO v_bs FROM public.business_settings WHERE setting_key = 'primary' LIMIT 1;
  SELECT * INTO v_ss FROM public.shipping_settings WHERE setting_key = 'primary' LIMIT 1;
  IF v_bs.default_tax_rule_id IS NOT NULL THEN
    SELECT * INTO v_tax FROM public.tax_rules WHERE id = v_bs.default_tax_rule_id AND is_active = true LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'business', jsonb_build_object(
      'business_name', coalesce(v_bs.business_name, 'Scoopy Bliss'),
      'tagline', coalesce(v_bs.tagline, 'Every Scoop, A Little Happiness!'),
      'website_title', coalesce(v_bs.website_title, 'Scoopy Bliss — Ice Creams & Desserts'),
      'logo_url', v_bs.logo_url,
      'contact_email', v_bs.contact_email,
      'contact_phone', v_bs.contact_phone,
      'gstin', v_bs.gstin,
      'support_hours', v_bs.support_hours,
      'currency', coalesce(v_bs.currency, 'INR'),
      'operating_country', coalesce(v_bs.operating_country, 'India'),
      'operating_state', coalesce(v_bs.operating_state, 'Karnataka'),
      'operating_city', v_bs.operating_city,
      'store_address', v_bs.store_address,
      'store_description', v_bs.store_description,
      'is_open_for_orders', coalesce(v_bs.is_open_for_orders, false),
      'cod_enabled', coalesce(v_bs.cod_enabled, false),
      'newsletter_enabled', coalesce(v_bs.newsletter_enabled, false),
      'gst_enabled', coalesce(v_bs.gst_enabled, false),
      'gst_registration_status', coalesce(v_bs.gst_registration_status, 'unregistered'),
      'razorpay_enabled', coalesce(v_bs.razorpay_enabled, false),
      'razorpay_mode', coalesce(v_bs.razorpay_mode, 'test'),
      'enabled_payment_methods', coalesce(v_bs.enabled_payment_methods, '["upi","card","netbanking","wallet"]'::jsonb),
      'customer_invoice_download_enabled', coalesce(v_bs.customer_invoice_download_enabled, true)
    ),
    'shipping', jsonb_build_object(
      'delivery_fee', v_ss.delivery_fee,
      'free_delivery_threshold', v_ss.free_delivery_threshold,
      'coverage_area', v_ss.coverage_area,
      'delivery_notes', v_ss.delivery_notes,
      'is_delivery_enabled', coalesce(v_ss.is_delivery_enabled, false),
      'is_pickup_enabled', coalesce(v_ss.is_pickup_enabled, false),
      'serviceable_pincodes', coalesce(v_ss.serviceable_pincodes, '[]'::jsonb),
      'delivery_zones', coalesce(v_ss.delivery_zones, '[]'::jsonb),
      'estimated_delivery_time', v_ss.estimated_delivery_time,
      'delivery_slots', coalesce(v_ss.delivery_slots, '[]'::jsonb),
      'delivery_method', coalesce(v_ss.delivery_method, 'insulated_local')
    ),
    'default_tax_rule', CASE WHEN v_tax.id IS NOT NULL THEN jsonb_build_object(
      'id', v_tax.id,
      'name', v_tax.name,
      'cgst_rate', v_tax.cgst_rate,
      'sgst_rate', v_tax.sgst_rate,
      'igst_rate', v_tax.igst_rate,
      'is_tax_inclusive', v_tax.is_tax_inclusive
    ) ELSE NULL END
  );
END;
$$;

-- Ensure authenticated customer has a linked public.customers record
CREATE OR REPLACE FUNCTION public.ensure_my_customer_record()
RETURNS public.customers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prof public.profiles;
  v_cust public.customers;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_cust FROM public.customers WHERE profile_id = v_uid LIMIT 1;
  IF FOUND THEN
    RETURN v_cust;
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.customers (profile_id, full_name, email, phone)
  VALUES (
    v_uid,
    coalesce(nullif(trim(v_prof.full_name), ''), split_part(coalesce(v_prof.email, 'Customer'), '@', 1)),
    v_prof.email,
    v_prof.phone
  )
  RETURNING * INTO v_cust;

  RETURN v_cust;
END;
$$;

-- Validate coupon for storefront cart without exposing unused coupon list
CREATE OR REPLACE FUNCTION public.validate_coupon_for_cart(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons;
  v_code text := upper(trim(coalesce(p_code, '')));
  v_subtotal numeric := greatest(coalesce(p_subtotal, 0), 0);
  v_discount numeric := 0;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Please enter a coupon code.');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(trim(code)) = v_code
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Coupon code not found or inactive.');
  END IF;

  IF v_coupon.starts_at IS NOT NULL AND v_coupon.starts_at > now() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon is not active yet.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has reached its usage limit.');
  END IF;

  IF v_subtotal < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'message', format('Minimum order amount of ₹%s required for this coupon.', to_char(v_coupon.min_order_amount, 'FM999999990.00'))
    );
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := round((v_subtotal * v_coupon.discount_value / 100.0)::numeric, 2);
    IF v_coupon.max_discount_amount IS NOT NULL AND v_discount > v_coupon.max_discount_amount THEN
      v_discount := v_coupon.max_discount_amount;
    END IF;
  ELSE
    v_discount := least(v_coupon.discount_value, v_subtotal);
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'message', 'Coupon applied successfully!',
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'max_discount_amount', v_coupon.max_discount_amount,
    'min_order_amount', v_coupon.min_order_amount,
    'discount_amount', v_discount
  );
END;
$$;

-- Atomic customer order placement (server-side price, customization, tax, coupon, delivery & stock check)
CREATE OR REPLACE FUNCTION public.place_customer_order(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_bs public.business_settings;
  v_ss public.shipping_settings;
  v_existing public.orders;
  v_idempotency_key text := nullif(trim(coalesce(p_payload ->> 'idempotency_key', '')), '');
  v_fulfillment text := coalesce(p_payload ->> 'fulfillment_method', 'delivery');
  v_payment_method text := coalesce(p_payload ->> 'payment_method', 'pending_payment');
  v_customer_id uuid;
  v_cust_rec public.customers;
  v_cust_name text := trim(coalesce(p_payload ->> 'customer_name', ''));
  v_cust_email text := nullif(trim(coalesce(p_payload ->> 'customer_email', '')), '');
  v_cust_phone text := nullif(trim(coalesce(p_payload ->> 'customer_phone', '')), '');
  v_address jsonb := coalesce(p_payload -> 'delivery_address', '{}'::jsonb);
  v_notes text := nullif(trim(coalesce(p_payload ->> 'notes', '')), '');
  v_req_date date := NULL;
  v_coupon_code text := nullif(trim(coalesce(p_payload ->> 'coupon_code', '')), '');
  v_coupon public.coupons;
  v_coupon_id uuid := NULL;
  v_items jsonb := p_payload -> 'items';
  v_item jsonb;
  v_prod public.products;
  v_variant public.product_variants;
  v_tax_rule public.tax_rules;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_cust_total numeric(12, 2);
  v_cust_arr jsonb;
  v_cust_sel jsonb;
  v_opt public.customization_options;
  v_grp public.customization_groups;
  v_req_grp record;
  v_tax_rate numeric(5, 2);
  v_line_base numeric(12, 2);
  v_line_tax numeric(12, 2);
  v_line_total numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
  v_tax_total numeric(12, 2) := 0;
  v_discount_amount numeric(12, 2) := 0;
  v_delivery_fee numeric(12, 2) := 0;
  v_total_amount numeric(12, 2) := 0;
  v_order_number text;
  v_tracking_token text;
  v_order public.orders;
  v_prev_qty integer;
  v_next_qty integer;
  v_next_avail text;
  v_item_rows jsonb := '[]'::jsonb;
  v_item_row jsonb;
BEGIN
  -- 1. Idempotency check
  IF v_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.orders WHERE idempotency_key = v_idempotency_key LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'id', v_existing.id,
        'order_number', v_existing.order_number,
        'tracking_token', v_existing.tracking_token,
        'status', v_existing.status,
        'payment_status', v_existing.payment_status,
        'subtotal_amount', v_existing.subtotal_amount,
        'discount_amount', v_existing.discount_amount,
        'delivery_fee', v_existing.delivery_fee,
        'tax_amount', v_existing.tax_amount,
        'total_amount', v_existing.total_amount,
        'placed_at', v_existing.placed_at
      );
    END IF;
  END IF;

  -- 2. Store availability & shipping settings checks
  SELECT * INTO v_bs FROM public.business_settings WHERE setting_key = 'primary' LIMIT 1;
  IF NOT FOUND OR NOT coalesce(v_bs.is_open_for_orders, false) THEN
    RAISE EXCEPTION 'Store is currently not accepting online orders.';
  END IF;

  SELECT * INTO v_ss FROM public.shipping_settings WHERE setting_key = 'primary' LIMIT 1;
  IF v_fulfillment = 'delivery' AND NOT coalesce(v_ss.is_delivery_enabled, false) THEN
    RAISE EXCEPTION 'Delivery is currently disabled.';
  ELSIF v_fulfillment = 'pickup' AND NOT coalesce(v_ss.is_pickup_enabled, false) THEN
    RAISE EXCEPTION 'Store pickup is currently disabled.';
  ELSIF v_fulfillment NOT IN ('delivery', 'pickup') THEN
    RAISE EXCEPTION 'Invalid fulfillment method.';
  END IF;

  IF v_payment_method = 'cod' THEN
    IF NOT coalesce(v_bs.cod_enabled, false) THEN
      RAISE EXCEPTION 'Cash on Delivery is currently disabled.';
    END IF;
  ELSIF v_payment_method = 'razorpay' THEN
    IF NOT coalesce(v_bs.razorpay_enabled, false) THEN
      RAISE EXCEPTION 'Online payment via Razorpay is currently disabled.';
    END IF;
  ELSIF v_payment_method <> 'pending_payment' THEN
    RAISE EXCEPTION 'Unsupported payment method.';
  END IF;

  IF v_fulfillment = 'delivery'
     AND jsonb_typeof(v_ss.serviceable_pincodes) = 'array'
     AND jsonb_array_length(v_ss.serviceable_pincodes) > 0 THEN
    IF NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(v_ss.serviceable_pincodes) p
      WHERE trim(p) = trim(coalesce(v_address ->> 'pincode', ''))
    ) THEN
      RAISE EXCEPTION 'Sorry, delivery is not yet available for pincode %.', coalesce(v_address ->> 'pincode', '');
    END IF;
  END IF;

  IF v_items IS NULL OR jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  IF nullif(trim(coalesce(p_payload ->> 'requested_delivery_date', '')), '') IS NOT NULL THEN
    v_req_date := (p_payload ->> 'requested_delivery_date')::date;
  END IF;

  -- 3. Resolve authenticated customer identity
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Please sign in to place an order.';
  END IF;

  v_cust_rec := public.ensure_my_customer_record();
  v_customer_id := v_cust_rec.id;
  IF v_cust_name = '' THEN v_cust_name := v_cust_rec.full_name; END IF;
  IF v_cust_email IS NULL THEN v_cust_email := v_cust_rec.email; END IF;
  IF v_cust_phone IS NULL THEN v_cust_phone := v_cust_rec.phone; END IF;

  IF v_cust_name = '' THEN
    RAISE EXCEPTION 'Customer full name is required.';
  END IF;
  IF v_cust_phone IS NULL THEN
    RAISE EXCEPTION 'Customer phone number is required.';
  END IF;

  IF v_fulfillment = 'delivery' THEN
    IF nullif(trim(coalesce(v_address ->> 'address_line1', '')), '') IS NULL
       OR nullif(trim(coalesce(v_address ->> 'city', '')), '') IS NULL
       OR nullif(trim(coalesce(v_address ->> 'pincode', '')), '') IS NULL THEN
      RAISE EXCEPTION 'Complete delivery address (address line 1, city, pincode) is required.';
    END IF;
  END IF;

  -- 4. Validate and price each cart item atomically
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_items)
  LOOP
    v_qty := coalesce((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be at least 1.';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::uuid
    FOR UPDATE;

    IF NOT FOUND OR NOT v_prod.is_active OR v_prod.availability_status = 'discontinued' THEN
      RAISE EXCEPTION 'One or more products in your cart are no longer available.';
    END IF;

    IF v_prod.track_inventory AND v_prod.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (available: %).', v_prod.name, v_prod.stock_quantity;
    END IF;

    -- Variant check
    v_variant := NULL;
    IF nullif(v_item ->> 'variant_id', '') IS NOT NULL THEN
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = (v_item ->> 'variant_id')::uuid
        AND product_id = v_prod.id
        AND is_available = true;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected variant for % is unavailable.', v_prod.name;
      END IF;
    END IF;

    v_unit_price := coalesce(v_prod.sale_price, v_prod.base_price) + coalesce(v_variant.price_difference, 0);

    -- Customization validation & pricing
    v_cust_total := 0;
    v_cust_arr := '[]'::jsonb;
    IF jsonb_typeof(v_item -> 'customizations') = 'array' THEN
      FOR v_cust_sel IN SELECT * FROM jsonb_array_elements(v_item -> 'customizations')
      LOOP
        SELECT * INTO v_grp
        FROM public.customization_groups cg
        JOIN public.product_customization_groups pcg ON pcg.group_id = cg.id
        WHERE cg.id = (v_cust_sel ->> 'group_id')::uuid
          AND pcg.product_id = v_prod.id
          AND cg.is_active = true;

        IF NOT FOUND THEN
          CONTINUE;
        END IF;

        IF v_grp.selection_type = 'text' THEN
          IF nullif(trim(coalesce(v_cust_sel ->> 'text_value', '')), '') IS NOT NULL THEN
            v_cust_arr := v_cust_arr || jsonb_build_array(jsonb_build_object(
              'group_id', v_grp.id,
              'group_name', v_grp.name,
              'text_value', trim(v_cust_sel ->> 'text_value'),
              'additional_charge', 0
            ));
          END IF;
        ELSIF nullif(v_cust_sel ->> 'option_id', '') IS NOT NULL THEN
          SELECT * INTO v_opt
          FROM public.customization_options
          WHERE id = (v_cust_sel ->> 'option_id')::uuid
            AND group_id = v_grp.id
            AND is_active = true;
          IF FOUND THEN
            v_cust_total := v_cust_total + v_opt.additional_charge;
            v_cust_arr := v_cust_arr || jsonb_build_array(jsonb_build_object(
              'group_id', v_grp.id,
              'group_name', v_grp.name,
              'option_id', v_opt.id,
              'option_name', v_opt.name,
              'additional_charge', v_opt.additional_charge
            ));
          END IF;
        END IF;
      END LOOP;
    END IF;

    -- Verify required customization groups for product
    FOR v_req_grp IN
      SELECT cg.id, cg.name
      FROM public.product_customization_groups pcg
      JOIN public.customization_groups cg ON cg.id = pcg.group_id
      WHERE pcg.product_id = v_prod.id AND cg.is_active = true AND cg.is_required = true
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(v_cust_arr) el
        WHERE (el ->> 'group_id')::uuid = v_req_grp.id
      ) THEN
        RAISE EXCEPTION 'Please select required customization "%" for %.', v_req_grp.name, v_prod.name;
      END IF;
    END LOOP;

    -- Tax computation
    v_tax_rule := NULL;
    IF v_prod.tax_rule_id IS NOT NULL THEN
      SELECT * INTO v_tax_rule FROM public.tax_rules WHERE id = v_prod.tax_rule_id AND is_active = true;
    ELSIF v_bs.default_tax_rule_id IS NOT NULL THEN
      SELECT * INTO v_tax_rule FROM public.tax_rules WHERE id = v_bs.default_tax_rule_id AND is_active = true;
    END IF;

    v_tax_rate := 0;
    v_line_base := round(((v_unit_price + v_cust_total) * v_qty)::numeric, 2);
    v_line_tax := 0;
    IF v_tax_rule.id IS NOT NULL THEN
      v_tax_rate := coalesce(v_tax_rule.cgst_rate, 0) + coalesce(v_tax_rule.sgst_rate, 0) + coalesce(v_tax_rule.igst_rate, 0);
      IF v_tax_rate > 0 THEN
        IF v_tax_rule.is_tax_inclusive THEN
          v_line_tax := round((v_line_base - (v_line_base / (1 + v_tax_rate / 100.0)))::numeric, 2);
          v_line_total := v_line_base;
        ELSE
          v_line_tax := round((v_line_base * v_tax_rate / 100.0)::numeric, 2);
          v_line_total := v_line_base + v_line_tax;
        END IF;
      ELSE
        v_line_total := v_line_base;
      END IF;
    ELSE
      v_line_total := v_line_base;
    END IF;

    v_subtotal := v_subtotal + v_line_base;
    v_tax_total := v_tax_total + CASE WHEN coalesce(v_tax_rule.is_tax_inclusive, true) THEN 0 ELSE v_line_tax END;

    -- Decrement inventory atomically immediately for COD/pending_payment; Razorpay deducts on verified payment
    IF v_prod.track_inventory AND v_payment_method <> 'razorpay' THEN
      v_prev_qty := v_prod.stock_quantity;
      v_next_qty := v_prev_qty - v_qty;
      v_next_avail := CASE
        WHEN v_next_qty = 0 THEN 'out_of_stock'
        WHEN v_next_qty <= v_prod.min_stock_level THEN 'low_stock'
        ELSE 'in_stock'
      END;

      UPDATE public.products
      SET stock_quantity = v_next_qty,
          availability_status = v_next_avail,
          updated_at = now()
      WHERE id = v_prod.id;

      INSERT INTO public.stock_movements (
        product_id, movement_type, quantity_delta, previous_quantity, new_quantity, reason, actor_name
      ) VALUES (
        v_prod.id, 'sale', -v_qty, v_prev_qty, v_next_qty, 'Customer order placement', v_cust_name
      );

      IF v_next_avail IN ('low_stock', 'out_of_stock') THEN
        INSERT INTO public.admin_notifications (
          type, title, message, severity, related_entity_type, related_entity_id
        ) VALUES (
          v_next_avail,
          CASE WHEN v_next_avail = 'out_of_stock' THEN 'Product Out of Stock' ELSE 'Low Stock Alert' END,
          format('%s now has %s units remaining after customer order.', v_prod.name, v_next_qty),
          CASE WHEN v_next_avail = 'out_of_stock' THEN 'error' ELSE 'warning' END,
          'product',
          v_prod.id
        );
      END IF;
    END IF;

    v_item_rows := v_item_rows || jsonb_build_array(jsonb_build_object(
      'product_id', v_prod.id,
      'variant_id', v_variant.id,
      'product_name_snapshot', v_prod.name,
      'sku_snapshot', coalesce(v_variant.sku, v_prod.sku),
      'variant_snapshot', v_variant.variant_label,
      'customizations_snapshot', v_cust_arr,
      'quantity', v_qty,
      'unit_price', v_unit_price,
      'customization_total', v_cust_total,
      'tax_rate_snapshot', v_tax_rate,
      'tax_amount_snapshot', v_line_tax,
      'line_total', v_line_total
    ));
  END LOOP;

  -- 5. Coupon validation & usage increment
  IF v_coupon_code IS NOT NULL THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(trim(code)) = upper(v_coupon_code)
      AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid or inactive coupon code.';
    END IF;
    IF v_coupon.starts_at IS NOT NULL AND v_coupon.starts_at > now() THEN
      RAISE EXCEPTION 'Coupon is not active yet.';
    END IF;
    IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN
      RAISE EXCEPTION 'Coupon has expired.';
    END IF;
    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'Coupon usage limit reached.';
    END IF;
    IF v_subtotal < v_coupon.min_order_amount THEN
      RAISE EXCEPTION 'Order subtotal does not meet coupon minimum.';
    END IF;

    v_coupon_id := v_coupon.id;
    IF v_coupon.discount_type = 'percentage' THEN
      v_discount_amount := round((v_subtotal * v_coupon.discount_value / 100.0)::numeric, 2);
      IF v_coupon.max_discount_amount IS NOT NULL AND v_discount_amount > v_coupon.max_discount_amount THEN
        v_discount_amount := v_coupon.max_discount_amount;
      END IF;
    ELSE
      v_discount_amount := least(v_coupon.discount_value, v_subtotal);
    END IF;

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  -- 6. Delivery fee calculation
  IF v_fulfillment = 'pickup' THEN
    v_delivery_fee := 0;
  ELSE
    IF v_ss.free_delivery_threshold IS NOT NULL AND v_subtotal >= v_ss.free_delivery_threshold THEN
      v_delivery_fee := 0;
    ELSE
      v_delivery_fee := coalesce(v_ss.delivery_fee, 0);
    END IF;
  END IF;

  v_total_amount := greatest(v_subtotal - v_discount_amount + v_tax_total + v_delivery_fee, 0);
  v_order_number := 'SB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(encode(gen_random_bytes(3), 'hex') FROM 1 FOR 5));
  v_tracking_token := encode(gen_random_bytes(8), 'hex');

  -- 7. Insert order, items, history, payment & admin notification
  INSERT INTO public.orders (
    order_number, customer_id, customer_name_snapshot, customer_email_snapshot, customer_phone_snapshot,
    delivery_address_snapshot, status, payment_status, payment_method, coupon_id, coupon_code_snapshot,
    subtotal_amount, discount_amount, delivery_fee, tax_amount, tax_snapshot, total_amount, notes,
    idempotency_key, tracking_token, requested_delivery_date, inventory_deducted, payment_expires_at
  ) VALUES (
    v_order_number,
    v_customer_id,
    v_cust_name,
    v_cust_email,
    v_cust_phone,
    CASE WHEN v_fulfillment = 'pickup' THEN jsonb_build_object('fulfillment_method', 'pickup') ELSE v_address || jsonb_build_object('fulfillment_method', 'delivery') END,
    'Order Placed',
    CASE WHEN v_payment_method = 'cod' THEN 'cod_pending' ELSE 'pending' END,
    v_payment_method,
    v_coupon_id,
    v_coupon.code,
    v_subtotal,
    v_discount_amount,
    v_delivery_fee,
    v_tax_total,
    jsonb_build_object(
      'gst_enabled', coalesce(v_bs.gst_enabled, false),
      'seller_state', coalesce(v_bs.operating_state, 'Karnataka'),
      'supply_state', coalesce(nullif(trim(v_address ->> 'state'), ''), coalesce(v_bs.operating_state, 'Karnataka')),
      'is_inter_state', lower(coalesce(nullif(trim(v_address ->> 'state'), ''), coalesce(v_bs.operating_state, 'Karnataka'))) <> lower(coalesce(v_bs.operating_state, 'Karnataka'))
    ),
    v_total_amount,
    v_notes,
    v_idempotency_key,
    v_tracking_token,
    v_req_date,
    (v_payment_method <> 'razorpay'),
    CASE WHEN v_payment_method = 'razorpay' THEN now() + interval '30 minutes' ELSE NULL END
  )
  RETURNING * INTO v_order;

  FOR v_item_row IN SELECT * FROM jsonb_array_elements(v_item_rows)
  LOOP
    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name_snapshot, sku_snapshot, variant_snapshot,
      customizations_snapshot, quantity, unit_price, customization_total, tax_rate_snapshot,
      tax_amount_snapshot, line_total
    ) VALUES (
      v_order.id,
      (v_item_row ->> 'product_id')::uuid,
      nullif(v_item_row ->> 'variant_id', '')::uuid,
      v_item_row ->> 'product_name_snapshot',
      v_item_row ->> 'sku_snapshot',
      v_item_row ->> 'variant_snapshot',
      v_item_row -> 'customizations_snapshot',
      (v_item_row ->> 'quantity')::integer,
      (v_item_row ->> 'unit_price')::numeric,
      (v_item_row ->> 'customization_total')::numeric,
      (v_item_row ->> 'tax_rate_snapshot')::numeric,
      (v_item_row ->> 'tax_amount_snapshot')::numeric,
      (v_item_row ->> 'line_total')::numeric
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, from_status, to_status, changed_by_name, note)
  VALUES (v_order.id, NULL, 'Order Placed', v_cust_name, 'Order placed via storefront');

  INSERT INTO public.payments (order_id, customer_id, payment_method, provider, amount, currency, status)
  VALUES (
    v_order.id,
    v_customer_id,
    v_payment_method,
    CASE WHEN v_payment_method = 'razorpay' THEN 'razorpay' ELSE 'manual' END,
    v_total_amount,
    coalesce(v_bs.currency, 'INR'),
    CASE WHEN v_payment_method = 'cod' THEN 'cod_pending' WHEN v_payment_method = 'razorpay' THEN 'created' ELSE 'pending' END
  );

  INSERT INTO public.admin_notifications (type, title, message, severity, related_entity_type, related_entity_id)
  VALUES ('order', 'New Customer Order', format('Order %s placed for ₹%s by %s.', v_order.order_number, to_char(v_total_amount, 'FM999999990.00'), v_cust_name), 'info', 'order', v_order.id);

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'tracking_token', v_order.tracking_token,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'subtotal_amount', v_order.subtotal_amount,
    'discount_amount', v_order.discount_amount,
    'delivery_fee', v_order.delivery_fee,
    'tax_amount', v_order.tax_amount,
    'total_amount', v_order.total_amount,
    'placed_at', v_order.placed_at
  );
END;
$$;

-- Guest & customer order tracking by order number + phone/email
CREATE OR REPLACE FUNCTION public.track_guest_order(
  p_order_number text,
  p_contact text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_num text := upper(trim(coalesce(p_order_number, '')));
  v_contact text := trim(coalesce(p_contact, ''));
  v_digits text := right(regexp_replace(v_contact, '\D', '', 'g'), 10);
  v_items jsonb;
  v_history jsonb;
BEGIN
  IF v_num = '' OR v_contact = '' THEN
    RAISE EXCEPTION 'Order number and email or phone are required.';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE upper(trim(order_number)) = v_num
    AND (
      lower(trim(coalesce(customer_email_snapshot, ''))) = lower(v_contact)
      OR (
        length(v_digits) >= 8
        AND right(regexp_replace(coalesce(customer_phone_snapshot, ''), '\D', '', 'g'), 10) = v_digits
      )
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', oi.id,
    'product_name_snapshot', oi.product_name_snapshot,
    'variant_snapshot', oi.variant_snapshot,
    'customizations_snapshot', oi.customizations_snapshot,
    'quantity', oi.quantity,
    'unit_price', oi.unit_price,
    'customization_total', oi.customization_total,
    'line_total', oi.line_total
  )), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', osh.id,
    'from_status', osh.from_status,
    'to_status', osh.to_status,
    'note', osh.note,
    'created_at', osh.created_at
  ) ORDER BY osh.created_at ASC), '[]'::jsonb)
  INTO v_history
  FROM public.order_status_history osh
  WHERE osh.order_id = v_order.id;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'subtotal_amount', v_order.subtotal_amount,
    'discount_amount', v_order.discount_amount,
    'delivery_fee', v_order.delivery_fee,
    'tax_amount', v_order.tax_amount,
    'total_amount', v_order.total_amount,
    'delivery_address_snapshot', v_order.delivery_address_snapshot,
    'placed_at', v_order.placed_at,
    'items', v_items,
    'history', v_history
  );
END;
$$;

-- Newsletter subscription (only when enabled in business_settings)
CREATE OR REPLACE FUNCTION public.subscribe_newsletter(p_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enabled boolean;
  v_email text := lower(trim(coalesce(p_email, '')));
BEGIN
  SELECT newsletter_enabled INTO v_enabled FROM public.business_settings WHERE setting_key = 'primary' LIMIT 1;
  IF NOT coalesce(v_enabled, false) THEN
    RAISE EXCEPTION 'Newsletter signup is currently disabled.';
  END IF;

  IF v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'Please enter a valid email address.';
  END IF;

  INSERT INTO public.newsletter_subscribers (email, is_active)
  VALUES (v_email, true)
  ON CONFLICT (email) DO UPDATE SET is_active = true;

  RETURN jsonb_build_object('subscribed', true, 'email', v_email);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_store_config() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_coupon_for_cart(text, numeric) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_my_customer_record() TO authenticated;
REVOKE ALL ON FUNCTION public.place_customer_order(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_customer_order(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.track_guest_order(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.subscribe_newsletter(text) TO anon, authenticated;

-- =============================================================================
-- SECTION 14B: PHASE 3 STAFF PANEL & RBAC FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.assign_staff_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.staff_code IS NULL OR trim(NEW.staff_code) = '' THEN
    NEW.staff_code := 'SB-STF-' || lpad(nextval('public.staff_code_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND (
        p.role = 'admin'
        OR (
          p.role IN ('manager', 'order_staff', 'kitchen_staff', 'delivery_staff')
          AND EXISTS (
            SELECT 1 FROM public.staff_records sr
            WHERE sr.profile_id = p.id AND sr.is_active = true
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(p_perm text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof public.profiles;
  v_staff public.staff_records;
  v_role_perms jsonb := '[]'::jsonb;
BEGIN
  SELECT * INTO v_prof FROM public.profiles WHERE id = auth.uid() AND is_active = true;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_prof.role = 'admin' THEN
    RETURN true;
  END IF;

  IF v_prof.role NOT IN ('manager', 'order_staff', 'kitchen_staff', 'delivery_staff') THEN
    RETURN false;
  END IF;

  SELECT * INTO v_staff FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  SELECT permissions INTO v_role_perms FROM public.role_permissions WHERE role_name = v_staff.assigned_role;

  IF coalesce(v_staff.revoked_permissions, '[]'::jsonb) ? p_perm THEN
    RETURN false;
  END IF;

  RETURN (coalesce(v_role_perms, '[]'::jsonb) ? p_perm)
      OR (coalesce(v_staff.permissions, '[]'::jsonb) ? p_perm);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_staff_context()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof public.profiles;
  v_staff public.staff_records;
  v_role_perms jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE id = auth.uid() AND is_active = true;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_prof.role = 'admin' THEN
    SELECT permissions INTO v_role_perms FROM public.role_permissions WHERE role_name = 'admin';
    RETURN jsonb_build_object(
      'role', 'admin',
      'is_active', true,
      'staff_record', NULL,
      'role_permissions', coalesce(v_role_perms, '[]'::jsonb)
    );
  END IF;

  SELECT * INTO v_staff FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT permissions INTO v_role_perms FROM public.role_permissions WHERE role_name = v_staff.assigned_role;

  RETURN jsonb_build_object(
    'role', v_staff.assigned_role,
    'is_active', v_staff.is_active,
    'staff_record', to_jsonb(v_staff),
    'role_permissions', coalesce(v_role_perms, '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_self_staff_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) IN ('postgres', 'service_role', 'supabase_admin')
     OR (session_user IN ('postgres', 'supabase_admin') AND coalesce(nullif(current_setting('role', true), ''), 'none') = 'none') THEN
    RETURN NEW;
  END IF;

  IF NEW.profile_id = auth.uid() AND NOT public.is_admin() THEN
    IF NEW.assigned_role IS DISTINCT FROM OLD.assigned_role
       OR NEW.permissions IS DISTINCT FROM OLD.permissions
       OR NEW.revoked_permissions IS DISTINCT FROM OLD.revoked_permissions
       OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Staff members cannot modify their own role, permissions, or status.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_delivery_staff(
  p_order_id uuid,
  p_staff_id uuid
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_staff public.staff_records;
  v_actor_name text;
BEGIN
  IF NOT (public.is_admin() OR public.has_permission('delivery.assign')) THEN
    RAISE EXCEPTION 'Unauthorized: delivery assignment permission required.';
  END IF;

  SELECT * INTO v_staff FROM public.staff_records WHERE id = p_staff_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected delivery staff member is not active.';
  END IF;

  UPDATE public.orders
  SET assigned_delivery_staff_id = p_staff_id,
      updated_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Staff') INTO v_actor_name
  FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.staff_notifications (
    recipient_staff_id, recipient_role, type, title, message, related_order_id
  ) VALUES (
    p_staff_id, 'delivery_staff', 'delivery',
    'Delivery Assigned: ' || v_order.order_number,
    format('You have been assigned order %s for delivery.', v_order.order_number),
    p_order_id
  );

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  ) VALUES (
    auth.uid(), v_actor_name, 'delivery_assigned', 'order', p_order_id, v_order.order_number,
    jsonb_build_object('assigned_staff_id', p_staff_id, 'assigned_staff_name', v_staff.full_name)
  );

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_delivery_attempt(
  p_order_id uuid,
  p_reason text
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_staff public.staff_records;
  v_actor_name text;
BEGIN
  IF NOT (public.is_admin() OR public.has_permission('delivery.update')) THEN
    RAISE EXCEPTION 'Unauthorized: delivery update permission required.';
  END IF;

  IF NOT public.is_admin() THEN
    SELECT * INTO v_staff FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true;
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF v_order.assigned_delivery_staff_id IS DISTINCT FROM v_staff.id AND NOT public.has_permission('delivery.assign') THEN
      RAISE EXCEPTION 'Unauthorized: you can only update deliveries assigned to you.';
    END IF;
  END IF;

  UPDATE public.orders
  SET delivery_attempt_count = coalesce(delivery_attempt_count, 0) + 1,
      delivery_failure_reason = trim(p_reason),
      updated_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Delivery Staff') INTO v_actor_name
  FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.staff_notifications (
    recipient_role, type, title, message, related_order_id
  ) VALUES (
    'manager', 'delivery_issue',
    'Delivery Issue: ' || v_order.order_number,
    format('%s reported: %s', v_actor_name, trim(p_reason)),
    p_order_id
  );

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  ) VALUES (
    auth.uid(), v_actor_name, 'delivery_attempt_recorded', 'order', p_order_id, v_order.order_number,
    jsonb_build_object('attempt', v_order.delivery_attempt_count, 'reason', trim(p_reason))
  );

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_my_staff_activated()
RETURNS public.staff_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_staff public.staff_records;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_staff
  FROM public.staff_records
  WHERE profile_id = v_uid
     OR (v_email <> '' AND lower(email) = v_email)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No staff invitation record found for this account.';
  END IF;

  UPDATE public.staff_records
  SET profile_id = v_uid,
      invitation_status = 'activated',
      activated_at = coalesce(activated_at, now()),
      updated_at = now()
  WHERE id = v_staff.id
  RETURNING * INTO v_staff;

  UPDATE public.profiles
  SET role = v_staff.assigned_role,
      full_name = coalesce(nullif(trim(full_name), ''), v_staff.full_name),
      updated_at = now()
  WHERE id = v_uid;

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  ) VALUES (
    v_uid, v_staff.full_name, 'staff_activated_self', 'staff', v_staff.id, v_staff.full_name,
    jsonb_build_object('email', v_staff.email, 'role', v_staff.assigned_role)
  );

  RETURN v_staff;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_provision_staff_record(
  p_user_id uuid,
  p_full_name text,
  p_email text,
  p_phone text,
  p_assigned_role text,
  p_permissions jsonb DEFAULT '[]'::jsonb,
  p_revoked_permissions jsonb DEFAULT '[]'::jsonb,
  p_is_active boolean DEFAULT true,
  p_notes text DEFAULT NULL
)
RETURNS public.staff_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_staff public.staff_records;
  v_actor_name text;
  v_clean_email text := lower(trim(p_email));
  v_clean_name text := trim(p_full_name);
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: active administrator role required.';
  END IF;

  IF p_assigned_role NOT IN ('admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff') THEN
    RAISE EXCEPTION 'Invalid staff role: %', p_assigned_role;
  END IF;

  IF p_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, full_name, email, phone, role, is_active)
    VALUES (p_user_id, v_clean_name, v_clean_email, nullif(trim(coalesce(p_phone, '')), ''), p_assigned_role, p_is_active)
    ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        role = EXCLUDED.role,
        is_active = EXCLUDED.is_active,
        updated_at = now();
  END IF;

  INSERT INTO public.staff_records (
    profile_id, full_name, email, phone, assigned_role, permissions, revoked_permissions,
    is_active, notes, invited_at, invitation_status, activated_at
  )
  VALUES (
    p_user_id,
    v_clean_name,
    v_clean_email,
    nullif(trim(coalesce(p_phone, '')), ''),
    p_assigned_role,
    coalesce(p_permissions, '[]'::jsonb),
    coalesce(p_revoked_permissions, '[]'::jsonb),
    p_is_active,
    nullif(trim(coalesce(p_notes, '')), ''),
    now(),
    CASE WHEN p_user_id IS NOT NULL THEN 'activated' ELSE 'pending_activation' END,
    CASE WHEN p_user_id IS NOT NULL THEN now() ELSE NULL END
  )
  ON CONFLICT (email) DO UPDATE
  SET profile_id = coalesce(EXCLUDED.profile_id, public.staff_records.profile_id),
      full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone,
      assigned_role = EXCLUDED.assigned_role,
      permissions = EXCLUDED.permissions,
      revoked_permissions = EXCLUDED.revoked_permissions,
      is_active = EXCLUDED.is_active,
      notes = EXCLUDED.notes,
      invitation_status = CASE WHEN EXCLUDED.profile_id IS NOT NULL THEN 'activated' ELSE public.staff_records.invitation_status END,
      activated_at = CASE WHEN EXCLUDED.profile_id IS NOT NULL THEN coalesce(public.staff_records.activated_at, now()) ELSE public.staff_records.activated_at END,
      updated_at = now()
  RETURNING * INTO v_staff;

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Administrator') INTO v_actor_name
  FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.activity_logs (
    actor_id, actor_name, action, entity_type, entity_id, entity_label, details
  ) VALUES (
    auth.uid(), v_actor_name, 'staff_created', 'staff', v_staff.id, v_staff.full_name,
    jsonb_build_object('assigned_role', p_assigned_role, 'email', v_clean_email, 'auth_linked', p_user_id IS NOT NULL)
  );

  RETURN v_staff;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_staff_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_staff_context() TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_delivery_staff(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_delivery_attempt(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_my_staff_activated() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_provision_staff_record(uuid, text, text, text, text, jsonb, jsonb, boolean, text) TO authenticated;

-- =============================================================================
-- SECTION 14C: PHASE 4 PAYMENT CONFIRMATION, INVOICES & COD COLLECTION RPCS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.generate_order_invoice(p_order_id uuid)
RETURNS public.invoices
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.invoices;
  v_order public.orders;
  v_bs public.business_settings;
  v_items jsonb;
  v_seq integer;
  v_prefix text;
  v_inv_num text;
  v_doc_type text;
  v_is_inter boolean;
  v_cgst numeric(12, 2) := 0;
  v_sgst numeric(12, 2) := 0;
  v_igst numeric(12, 2) := 0;
  v_inv public.invoices;
BEGIN
  SELECT * INTO v_existing FROM public.invoices WHERE order_id = p_order_id LIMIT 1;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found for invoice generation.';
  END IF;

  SELECT * INTO v_bs FROM public.business_settings WHERE setting_key = 'primary' FOR UPDATE;

  v_prefix := coalesce(nullif(trim(v_bs.invoice_prefix), ''), 'SB-INV');
  v_seq := coalesce(v_bs.invoice_next_seq, 1);
  v_inv_num := v_prefix || '-' || to_char(now(), 'YYYY') || '-' || lpad(v_seq::text, 5, '0');

  UPDATE public.business_settings
  SET invoice_next_seq = v_seq + 1, updated_at = now()
  WHERE id = v_bs.id;

  v_doc_type := CASE
    WHEN coalesce(v_bs.gst_enabled, false)
      AND coalesce(v_bs.gst_registration_status, 'unregistered') = 'registered'
      AND nullif(trim(coalesce(v_bs.gstin, '')), '') IS NOT NULL
    THEN 'TAX_INVOICE'
    ELSE 'RETAIL_RECEIPT'
  END;

  v_is_inter := coalesce((v_order.tax_snapshot ->> 'is_inter_state')::boolean, false);
  IF v_order.tax_amount > 0 THEN
    IF v_is_inter THEN
      v_igst := v_order.tax_amount;
    ELSE
      v_cgst := round((v_order.tax_amount / 2.0)::numeric, 2);
      v_sgst := v_order.tax_amount - v_cgst;
    END IF;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'product_name', oi.product_name_snapshot,
    'sku', oi.sku_snapshot,
    'variant', oi.variant_snapshot,
    'customizations', oi.customizations_snapshot,
    'quantity', oi.quantity,
    'unit_price', oi.unit_price,
    'customization_total', oi.customization_total,
    'tax_rate', oi.tax_rate_snapshot,
    'tax_amount', oi.tax_amount_snapshot,
    'line_total', oi.line_total
  )), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = p_order_id;

  INSERT INTO public.invoices (
    invoice_number, order_id, customer_id, document_type,
    seller_snapshot, customer_snapshot, items_snapshot, tax_breakdown,
    subtotal_amount, discount_amount, delivery_fee, tax_amount, total_amount,
    payment_method, payment_status
  ) VALUES (
    v_inv_num,
    v_order.id,
    v_order.customer_id,
    v_doc_type,
    jsonb_build_object(
      'business_name', coalesce(v_bs.business_name, 'Scoopy Bliss'),
      'address', v_bs.store_address,
      'city', v_bs.operating_city,
      'state', v_bs.operating_state,
      'country', v_bs.operating_country,
      'gstin', v_bs.gstin,
      'contact_email', v_bs.contact_email,
      'contact_phone', v_bs.contact_phone,
      'footer', v_bs.invoice_footer
    ),
    jsonb_build_object(
      'name', v_order.customer_name_snapshot,
      'email', v_order.customer_email_snapshot,
      'phone', v_order.customer_phone_snapshot,
      'delivery_address', v_order.delivery_address_snapshot
    ),
    v_items,
    jsonb_build_object(
      'is_inter_state', v_is_inter,
      'cgst_amount', v_cgst,
      'sgst_amount', v_sgst,
      'igst_amount', v_igst
    ),
    v_order.subtotal_amount,
    v_order.discount_amount,
    v_order.delivery_fee,
    v_order.tax_amount,
    v_order.total_amount,
    v_order.payment_method,
    v_order.payment_status
  )
  RETURNING * INTO v_inv;

  RETURN v_inv;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_paid_order(
  p_order_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_payment_method text,
  p_amount numeric,
  p_raw_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_item record;
  v_prod public.products;
  v_prev_qty integer;
  v_next_qty integer;
  v_next_avail text;
  v_inv public.invoices;
BEGIN
  IF current_setting('role', true) NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Unauthorized: service role required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  -- Idempotent exit if already paid and inventory deducted
  IF v_order.payment_status = 'paid' AND v_order.inventory_deducted THEN
    v_inv := public.generate_order_invoice(v_order.id);
    RETURN jsonb_build_object('order', to_jsonb(v_order), 'invoice', to_jsonb(v_inv), 'already_confirmed', true);
  END IF;

  -- Deduct inventory atomically exactly once
  IF NOT coalesce(v_order.inventory_deducted, false) THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
    LOOP
      SELECT * INTO v_prod FROM public.products WHERE id = v_item.product_id FOR UPDATE;
      IF FOUND AND v_prod.track_inventory THEN
        v_prev_qty := v_prod.stock_quantity;
        v_next_qty := greatest(v_prev_qty - v_item.quantity, 0);
        v_next_avail := CASE
          WHEN v_next_qty = 0 THEN 'out_of_stock'
          WHEN v_next_qty <= v_prod.min_stock_level THEN 'low_stock'
          ELSE 'in_stock'
        END;

        UPDATE public.products
        SET stock_quantity = v_next_qty, availability_status = v_next_avail, updated_at = now()
        WHERE id = v_prod.id;

        INSERT INTO public.stock_movements (
          product_id, movement_type, quantity_delta, previous_quantity, new_quantity, reason, actor_name
        ) VALUES (
          v_prod.id, 'sale', -v_item.quantity, v_prev_qty, v_next_qty, 'Verified Razorpay order ' || v_order.order_number, v_order.customer_name_snapshot
        );
      END IF;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET payment_status = 'paid',
      status = CASE WHEN status = 'Order Placed' THEN 'Order Confirmed' ELSE status END,
      razorpay_order_id = coalesce(p_razorpay_order_id, razorpay_order_id),
      inventory_deducted = true,
      updated_at = now()
  WHERE id = v_order.id
  RETURNING * INTO v_order;

  UPDATE public.payments
  SET razorpay_order_id = coalesce(p_razorpay_order_id, razorpay_order_id),
      razorpay_payment_id = coalesce(p_razorpay_payment_id, razorpay_payment_id),
      payment_method = coalesce(nullif(p_payment_method, ''), payment_method),
      provider = 'razorpay',
      provider_reference = coalesce(p_razorpay_payment_id, provider_reference),
      status = 'paid',
      paid_at = coalesce(paid_at, now()),
      verified_at = now(),
      metadata = coalesce(metadata, '{}'::jsonb) || coalesce(p_raw_payload, '{}'::jsonb),
      updated_at = now()
  WHERE order_id = v_order.id;

  IF v_order.status = 'Order Confirmed' THEN
    INSERT INTO public.order_status_history (order_id, from_status, to_status, changed_by_name, note)
    VALUES (v_order.id, 'Order Placed', 'Order Confirmed', 'Razorpay Verification', 'Payment verified and confirmed (' || coalesce(p_razorpay_payment_id, '') || ')');
  END IF;

  v_inv := public.generate_order_invoice(v_order.id);

  INSERT INTO public.admin_notifications (type, title, message, severity, related_entity_type, related_entity_id)
  VALUES ('order', 'Payment Verified: ' || v_order.order_number, format('₹%s received via Razorpay (%s).', to_char(p_amount, 'FM999999990.00'), coalesce(p_razorpay_payment_id, '')), 'info', 'order', v_order.id);

  RETURN jsonb_build_object('order', to_jsonb(v_order), 'invoice', to_jsonb(v_inv), 'already_confirmed', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_cod_collected(p_order_id uuid)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_actor_name text;
BEGIN
  IF NOT (public.is_admin() OR public.has_permission('delivery.update') OR public.has_permission('orders.confirm')) THEN
    RAISE EXCEPTION 'Unauthorized to mark COD collected.';
  END IF;

  UPDATE public.orders
  SET payment_status = 'paid', updated_at = now()
  WHERE id = p_order_id AND payment_method = 'cod'
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'COD order not found.';
  END IF;

  UPDATE public.payments
  SET status = 'paid', paid_at = now(), verified_at = now(), updated_at = now()
  WHERE order_id = p_order_id;

  PERFORM public.generate_order_invoice(p_order_id);

  SELECT coalesce(nullif(trim(full_name), ''), email, 'Staff') INTO v_actor_name FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.activity_logs (actor_id, actor_name, action, entity_type, entity_id, entity_label)
  VALUES (auth.uid(), v_actor_name, 'cod_payment_collected', 'order', p_order_id, v_order.order_number);

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_order_invoice(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_cod_collected(uuid) TO authenticated;

-- Updated-at and normalization triggers
DROP TRIGGER IF EXISTS trg_products_category_hierarchy ON public.products;
CREATE TRIGGER trg_products_category_hierarchy
  BEFORE INSERT OR UPDATE OF category_id, subcategory_id ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.validate_product_category_hierarchy();

DROP TRIGGER IF EXISTS trg_products_sync_availability ON public.products;
CREATE TRIGGER trg_products_sync_availability
  BEFORE INSERT OR UPDATE OF stock_quantity, min_stock_level, track_inventory, availability_status ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.sync_product_availability_from_stock();
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.prevent_non_admin_role_escalation();

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS trg_staff_records_updated_at ON public.staff_records;
CREATE TRIGGER trg_staff_records_updated_at BEFORE UPDATE ON public.staff_records FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tax_rules_updated_at ON public.tax_rules;
CREATE TRIGGER trg_tax_rules_updated_at BEFORE UPDATE ON public.tax_rules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_flavours_updated_at ON public.flavours;
CREATE TRIGGER trg_flavours_updated_at BEFORE UPDATE ON public.flavours FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sizes_updated_at ON public.sizes;
CREATE TRIGGER trg_sizes_updated_at BEFORE UPDATE ON public.sizes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customization_groups_updated_at ON public.customization_groups;
CREATE TRIGGER trg_customization_groups_updated_at BEFORE UPDATE ON public.customization_groups FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customization_options_updated_at ON public.customization_options;
CREATE TRIGGER trg_customization_options_updated_at BEFORE UPDATE ON public.customization_options FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_coupons_normalize_code ON public.coupons;
CREATE TRIGGER trg_coupons_normalize_code BEFORE INSERT OR UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.normalize_coupon_code();

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_promotions_updated_at ON public.promotions;
CREATE TRIGGER trg_promotions_updated_at BEFORE UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_banners_updated_at ON public.banners;
CREATE TRIGGER trg_banners_updated_at BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customer_addresses_updated_at ON public.customer_addresses;
CREATE TRIGGER trg_customer_addresses_updated_at BEFORE UPDATE ON public.customer_addresses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_shipping_settings_updated_at ON public.shipping_settings;
CREATE TRIGGER trg_shipping_settings_updated_at BEFORE UPDATE ON public.shipping_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_business_settings_updated_at ON public.business_settings;
CREATE TRIGGER trg_business_settings_updated_at BEFORE UPDATE ON public.business_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reviews_guard ON public.reviews;
CREATE TRIGGER trg_reviews_guard BEFORE INSERT OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.prevent_review_self_approval();

DROP TRIGGER IF EXISTS trg_staff_records_code ON public.staff_records;
CREATE TRIGGER trg_staff_records_code BEFORE INSERT ON public.staff_records FOR EACH ROW EXECUTE FUNCTION public.assign_staff_code();

DROP TRIGGER IF EXISTS trg_staff_records_self_guard ON public.staff_records;
CREATE TRIGGER trg_staff_records_self_guard BEFORE UPDATE ON public.staff_records FOR EACH ROW EXECUTE FUNCTION public.prevent_self_staff_escalation();

DROP TRIGGER IF EXISTS trg_staff_tasks_updated_at ON public.staff_tasks;
CREATE TRIGGER trg_staff_tasks_updated_at BEFORE UPDATE ON public.staff_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

UPDATE public.staff_records
SET staff_code = 'SB-STF-' || lpad(nextval('public.staff_code_seq')::text, 4, '0')
WHERE staff_code IS NULL;

-- Reporting & Dashboard Views (security_invoker = true ensures RLS applies)
CREATE OR REPLACE VIEW public.admin_dashboard_summary
WITH (security_invoker = true) AS
SELECT
  (SELECT count(*)::integer FROM public.products) AS total_products,
  (SELECT count(*)::integer FROM public.products WHERE is_active = true) AS active_products,
  (SELECT count(*)::integer FROM public.products WHERE is_active = false) AS inactive_products,
  (SELECT count(*)::integer FROM public.categories) AS total_categories,
  (SELECT count(*)::integer FROM public.orders) AS total_orders,
  (SELECT count(*)::integer FROM public.orders WHERE status IN ('Order Placed', 'Order Confirmed', 'Preparing', 'Ready for Delivery', 'Out for Delivery')) AS pending_orders,
  (SELECT count(*)::integer FROM public.orders WHERE status = 'Delivered') AS completed_orders,
  (SELECT count(*)::integer FROM public.customers) AS total_customers,
  (SELECT count(*)::integer FROM public.orders WHERE payment_status = 'paid' AND status NOT IN ('Cancelled', 'Refunded')) AS valid_sales_orders,
  coalesce((SELECT sum(total_amount) FROM public.orders WHERE payment_status = 'paid' AND status NOT IN ('Cancelled', 'Refunded')), 0)::numeric(12, 2) AS valid_sales_total,
  (SELECT count(*)::integer FROM public.products WHERE availability_status = 'low_stock' OR (track_inventory = true AND stock_quantity > 0 AND stock_quantity <= min_stock_level)) AS low_stock_products,
  (SELECT count(*)::integer FROM public.products WHERE availability_status = 'out_of_stock' OR (track_inventory = true AND stock_quantity = 0)) AS out_of_stock_products;

CREATE OR REPLACE VIEW public.admin_product_performance
WITH (security_invoker = true) AS
SELECT
  oi.product_id,
  oi.product_name_snapshot AS product_name,
  sum(oi.quantity)::integer AS units_sold,
  sum(oi.line_total)::numeric(12, 2) AS total_revenue,
  count(DISTINCT oi.order_id)::integer AS order_count
FROM public.order_items oi
JOIN public.orders o ON o.id = oi.order_id
WHERE o.payment_status = 'paid'
  AND o.status NOT IN ('Cancelled', 'Refunded')
GROUP BY oi.product_id, oi.product_name_snapshot;


-- =============================================================================
-- SECTION 15: ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flavours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customization_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_customization_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Profiles: own read/basic update (role changes blocked by trigger) or active admin
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_admin_only" ON public.profiles;
CREATE POLICY "profiles_insert_admin_only" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- Admin-only access policies across all Phase 1 operational tables
DROP POLICY IF EXISTS "staff_records_admin_all" ON public.staff_records;
CREATE POLICY "staff_records_admin_all" ON public.staff_records FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "tax_rules_admin_all" ON public.tax_rules;
CREATE POLICY "tax_rules_admin_all" ON public.tax_rules FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_all" ON public.categories;
CREATE POLICY "categories_admin_all" ON public.categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_admin_all" ON public.products;
CREATE POLICY "products_admin_all" ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_all" ON public.product_images;
CREATE POLICY "product_images_admin_all" ON public.product_images FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "flavours_admin_all" ON public.flavours;
CREATE POLICY "flavours_admin_all" ON public.flavours FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sizes_admin_all" ON public.sizes;
CREATE POLICY "sizes_admin_all" ON public.sizes FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_variants_admin_all" ON public.product_variants;
CREATE POLICY "product_variants_admin_all" ON public.product_variants FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customization_groups_admin_all" ON public.customization_groups;
CREATE POLICY "customization_groups_admin_all" ON public.customization_groups FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customization_options_admin_all" ON public.customization_options;
CREATE POLICY "customization_options_admin_all" ON public.customization_options FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_customization_groups_admin_all" ON public.product_customization_groups;
CREATE POLICY "product_customization_groups_admin_all" ON public.product_customization_groups FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "suppliers_admin_all" ON public.suppliers;
CREATE POLICY "suppliers_admin_all" ON public.suppliers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "supplier_purchases_admin_all" ON public.supplier_purchases;
CREATE POLICY "supplier_purchases_admin_all" ON public.supplier_purchases FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "stock_movements_admin_all" ON public.stock_movements;
CREATE POLICY "stock_movements_admin_all" ON public.stock_movements FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "coupons_admin_all" ON public.coupons;
CREATE POLICY "coupons_admin_all" ON public.coupons FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "promotions_admin_all" ON public.promotions;
CREATE POLICY "promotions_admin_all" ON public.promotions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "banners_admin_all" ON public.banners;
CREATE POLICY "banners_admin_all" ON public.banners FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customers_admin_all" ON public.customers;
CREATE POLICY "customers_admin_all" ON public.customers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "customer_addresses_admin_all" ON public.customer_addresses;
CREATE POLICY "customer_addresses_admin_all" ON public.customer_addresses FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "orders_admin_all" ON public.orders;
CREATE POLICY "orders_admin_all" ON public.orders FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_items_admin_all" ON public.order_items;
CREATE POLICY "order_items_admin_all" ON public.order_items FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_status_history_admin_all" ON public.order_status_history;
CREATE POLICY "order_status_history_admin_all" ON public.order_status_history FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "payments_admin_all" ON public.payments;
CREATE POLICY "payments_admin_all" ON public.payments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "shipping_settings_admin_all" ON public.shipping_settings;
CREATE POLICY "shipping_settings_admin_all" ON public.shipping_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "business_settings_admin_all" ON public.business_settings;
CREATE POLICY "business_settings_admin_all" ON public.business_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_notifications_admin_all" ON public.admin_notifications;
CREATE POLICY "admin_notifications_admin_all" ON public.admin_notifications FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "activity_logs_admin_all" ON public.activity_logs;
CREATE POLICY "activity_logs_admin_all" ON public.activity_logs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "wishlists_admin_all" ON public.wishlists;
CREATE POLICY "wishlists_admin_all" ON public.wishlists FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_admin_all" ON public.reviews;
CREATE POLICY "reviews_admin_all" ON public.reviews FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "newsletter_subscribers_admin_all" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_subscribers_admin_all" ON public.newsletter_subscribers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =============================================================================
-- SECTION 15B: PHASE 2 PUBLIC STOREFRONT & CUSTOMER-SCOPED RLS POLICIES
-- =============================================================================

-- Public read access for active storefront catalogue & marketing
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT TO anon, authenticated
  USING (is_active = true AND availability_status <> 'discontinued');

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true));

DROP POLICY IF EXISTS "flavours_public_read" ON public.flavours;
CREATE POLICY "flavours_public_read" ON public.flavours FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "sizes_public_read" ON public.sizes;
CREATE POLICY "sizes_public_read" ON public.sizes FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants FOR SELECT TO anon, authenticated
  USING (is_available = true AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true));

DROP POLICY IF EXISTS "customization_groups_public_read" ON public.customization_groups;
CREATE POLICY "customization_groups_public_read" ON public.customization_groups FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "customization_options_public_read" ON public.customization_options;
CREATE POLICY "customization_options_public_read" ON public.customization_options FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "product_customization_groups_public_read" ON public.product_customization_groups;
CREATE POLICY "product_customization_groups_public_read" ON public.product_customization_groups FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true));

DROP POLICY IF EXISTS "banners_public_read" ON public.banners;
CREATE POLICY "banners_public_read" ON public.banners FOR SELECT TO anon, authenticated
  USING (is_active = true AND (starts_at IS NULL OR starts_at <= now()) AND (expires_at IS NULL OR expires_at > now()));

DROP POLICY IF EXISTS "promotions_public_read" ON public.promotions;
CREATE POLICY "promotions_public_read" ON public.promotions FOR SELECT TO anon, authenticated
  USING (is_active = true AND (starts_at IS NULL OR starts_at <= now()) AND (expires_at IS NULL OR expires_at > now()));

DROP POLICY IF EXISTS "tax_rules_public_read" ON public.tax_rules;
CREATE POLICY "tax_rules_public_read" ON public.tax_rules FOR SELECT TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "shipping_settings_public_read" ON public.shipping_settings;
CREATE POLICY "shipping_settings_public_read" ON public.shipping_settings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reviews_public_approved_read" ON public.reviews;
CREATE POLICY "reviews_public_approved_read" ON public.reviews FOR SELECT TO anon, authenticated
  USING (is_approved = true);

-- Customer-scoped access for authenticated users
DROP POLICY IF EXISTS "customers_self_select" ON public.customers;
CREATE POLICY "customers_self_select" ON public.customers FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "customers_self_update" ON public.customers;
CREATE POLICY "customers_self_update" ON public.customers FOR UPDATE TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

DROP POLICY IF EXISTS "customer_addresses_self_all" ON public.customer_addresses;
CREATE POLICY "customer_addresses_self_all" ON public.customer_addresses FOR ALL TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()))
  WITH CHECK (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "wishlists_self_all" ON public.wishlists;
CREATE POLICY "wishlists_self_all" ON public.wishlists FOR ALL TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()))
  WITH CHECK (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "reviews_self_all" ON public.reviews;
CREATE POLICY "reviews_self_all" ON public.reviews FOR ALL TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()))
  WITH CHECK (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "orders_self_select" ON public.orders;
CREATE POLICY "orders_self_select" ON public.orders FOR SELECT TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "order_items_self_select" ON public.order_items;
CREATE POLICY "order_items_self_select" ON public.order_items FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders WHERE customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid())));

DROP POLICY IF EXISTS "order_status_history_self_select" ON public.order_status_history;
CREATE POLICY "order_status_history_self_select" ON public.order_status_history FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders WHERE customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid())));

-- =============================================================================
-- SECTION 15C: PHASE 3 STAFF PANEL & RBAC RLS POLICIES
-- =============================================================================

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_support_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "role_permissions_staff_read" ON public.role_permissions;
CREATE POLICY "role_permissions_staff_read" ON public.role_permissions FOR SELECT TO authenticated
  USING (public.is_staff_or_admin());

DROP POLICY IF EXISTS "role_permissions_admin_all" ON public.role_permissions;
CREATE POLICY "role_permissions_admin_all" ON public.role_permissions FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_records_self_or_permitted_read" ON public.staff_records;
CREATE POLICY "staff_records_self_or_permitted_read" ON public.staff_records FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR public.has_permission('staff.view') OR public.has_permission('tasks.manage') OR public.has_permission('delivery.assign'));

DROP POLICY IF EXISTS "staff_records_self_basic_update" ON public.staff_records;
CREATE POLICY "staff_records_self_basic_update" ON public.staff_records FOR UPDATE TO authenticated
  USING (profile_id = auth.uid() AND is_active = true)
  WITH CHECK (profile_id = auth.uid() AND is_active = true);

DROP POLICY IF EXISTS "staff_tasks_admin_all" ON public.staff_tasks;
CREATE POLICY "staff_tasks_admin_all" ON public.staff_tasks FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_tasks_staff_read" ON public.staff_tasks;
CREATE POLICY "staff_tasks_staff_read" ON public.staff_tasks FOR SELECT TO authenticated
  USING (
    public.has_permission('tasks.manage')
    OR assigned_to IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  );

DROP POLICY IF EXISTS "staff_tasks_staff_insert" ON public.staff_tasks;
CREATE POLICY "staff_tasks_staff_insert" ON public.staff_tasks FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('tasks.manage'));

DROP POLICY IF EXISTS "staff_tasks_staff_update" ON public.staff_tasks;
CREATE POLICY "staff_tasks_staff_update" ON public.staff_tasks FOR UPDATE TO authenticated
  USING (
    public.has_permission('tasks.manage')
    OR assigned_to IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  )
  WITH CHECK (
    public.has_permission('tasks.manage')
    OR assigned_to IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  );

DROP POLICY IF EXISTS "staff_notifications_admin_all" ON public.staff_notifications;
CREATE POLICY "staff_notifications_admin_all" ON public.staff_notifications FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_notifications_staff_read_update" ON public.staff_notifications;
CREATE POLICY "staff_notifications_staff_read_update" ON public.staff_notifications FOR SELECT TO authenticated
  USING (
    recipient_staff_id IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
    OR recipient_role IN (SELECT assigned_role FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  );

DROP POLICY IF EXISTS "staff_notifications_staff_mark_read" ON public.staff_notifications;
CREATE POLICY "staff_notifications_staff_mark_read" ON public.staff_notifications FOR UPDATE TO authenticated
  USING (
    recipient_staff_id IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
    OR recipient_role IN (SELECT assigned_role FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  )
  WITH CHECK (
    recipient_staff_id IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
    OR recipient_role IN (SELECT assigned_role FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
  );

DROP POLICY IF EXISTS "order_support_notes_admin_all" ON public.order_support_notes;
CREATE POLICY "order_support_notes_admin_all" ON public.order_support_notes FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_support_notes_staff_read" ON public.order_support_notes;
CREATE POLICY "order_support_notes_staff_read" ON public.order_support_notes FOR SELECT TO authenticated
  USING (public.has_permission('support.view') OR public.has_permission('orders.view'));

DROP POLICY IF EXISTS "order_support_notes_staff_insert" ON public.order_support_notes;
CREATE POLICY "order_support_notes_staff_insert" ON public.order_support_notes FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('support.manage'));

-- Scoped operational RLS for staff (alongside admin policies)
DROP POLICY IF EXISTS "orders_staff_select" ON public.orders;
CREATE POLICY "orders_staff_select" ON public.orders FOR SELECT TO authenticated
  USING (
    public.has_permission('orders.view')
    OR public.has_permission('kitchen.view')
    OR public.has_permission('support.view')
    OR (
      public.has_permission('delivery.view')
      AND assigned_delivery_staff_id IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
    )
  );

DROP POLICY IF EXISTS "order_items_staff_select" ON public.order_items;
CREATE POLICY "order_items_staff_select" ON public.order_items FOR SELECT TO authenticated
  USING (
    public.has_permission('orders.view')
    OR public.has_permission('kitchen.view')
    OR public.has_permission('support.view')
    OR (
      public.has_permission('delivery.view')
      AND order_id IN (
        SELECT id FROM public.orders
        WHERE assigned_delivery_staff_id IN (SELECT id FROM public.staff_records WHERE profile_id = auth.uid() AND is_active = true)
      )
    )
  );

DROP POLICY IF EXISTS "order_status_history_staff_select" ON public.order_status_history;
CREATE POLICY "order_status_history_staff_select" ON public.order_status_history FOR SELECT TO authenticated
  USING (public.has_permission('orders.view') OR public.has_permission('kitchen.view') OR public.has_permission('delivery.view'));

DROP POLICY IF EXISTS "stock_movements_staff_select" ON public.stock_movements;
CREATE POLICY "stock_movements_staff_select" ON public.stock_movements FOR SELECT TO authenticated
  USING (public.has_permission('inventory.view'));

DROP POLICY IF EXISTS "customers_staff_select" ON public.customers;
CREATE POLICY "customers_staff_select" ON public.customers FOR SELECT TO authenticated
  USING (public.has_permission('support.view') OR public.has_permission('orders.view'));

-- Append-only activity_logs for permitted staff (no UPDATE/DELETE)
DROP POLICY IF EXISTS "activity_logs_staff_insert" ON public.activity_logs;
CREATE POLICY "activity_logs_staff_insert" ON public.activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_staff_or_admin());

DROP POLICY IF EXISTS "activity_logs_staff_read" ON public.activity_logs;
CREATE POLICY "activity_logs_staff_read" ON public.activity_logs FOR SELECT TO authenticated
  USING (public.has_permission('staff.view') OR public.has_permission('reports.view'));

-- =============================================================================
-- SECTION 15D: PHASE 4 PAYMENTS, INVOICES & WEBHOOKS RLS POLICIES
-- =============================================================================

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.razorpay_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "invoices_admin_all" ON public.invoices;
CREATE POLICY "invoices_admin_all" ON public.invoices FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "invoices_customer_self_select" ON public.invoices;
CREATE POLICY "invoices_customer_self_select" ON public.invoices FOR SELECT TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "payments_customer_self_select" ON public.payments;
CREATE POLICY "payments_customer_self_select" ON public.payments FOR SELECT TO authenticated
  USING (customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS "razorpay_webhook_events_admin_select" ON public.razorpay_webhook_events;
CREATE POLICY "razorpay_webhook_events_admin_select" ON public.razorpay_webhook_events FOR SELECT TO authenticated
  USING (public.is_admin());


-- =============================================================================
-- SECTION 16: SUPABASE STORAGE BUCKETS & ACCESS POLICIES
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('category-images', 'category-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('promotional-images', 'promotional-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('banner-images', 'banner-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('brand-logo', 'brand-logo', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "scoopy_public_image_read" ON storage.objects;
CREATE POLICY "scoopy_public_image_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo'));

DROP POLICY IF EXISTS "scoopy_admin_image_insert" ON storage.objects;
CREATE POLICY "scoopy_admin_image_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "scoopy_admin_image_update" ON storage.objects;
CREATE POLICY "scoopy_admin_image_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "scoopy_admin_image_delete" ON storage.objects;
CREATE POLICY "scoopy_admin_image_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo')
    AND public.is_admin()
  );


-- =============================================================================
-- SECTION 17: INITIAL CONFIGURATION & CONTROLLED DEV SEED DATA
-- =============================================================================
-- NOTE: Unconfirmed business facts (city, contact info, GSTIN, tax rates,
-- shipping fees) are intentionally left NULL / unset.
-- Catalogue items below are clearly marked is_seed_data = true.
-- ZERO fake orders, ZERO fake customers, ZERO fake suppliers are inserted.

INSERT INTO public.shipping_settings (
  setting_key, delivery_fee, free_delivery_threshold, coverage_area, delivery_notes, is_delivery_enabled, is_pickup_enabled
)
VALUES (
  'primary', NULL, NULL, NULL, 'Unconfirmed: configure delivery fee, threshold, and Karnataka coverage city once finalized.', false, false
)
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.business_settings (
  setting_key, business_name, tagline, website_title, currency, operating_country, operating_state,
  operating_city, contact_email, contact_phone, gstin, store_address, store_description, is_open_for_orders
)
VALUES (
  'primary',
  'Scoopy Bliss',
  'Every Scoop, A Little Happiness!',
  'Scoopy Bliss — Ice Creams & Desserts',
  'INR',
  'India',
  'Karnataka',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  'Single-brand online ice cream and dessert store in Karnataka, India.',
  false
)
ON CONFLICT (setting_key) DO NOTHING;

UPDATE public.business_settings bs
SET shipping_setting_id = ss.id
FROM public.shipping_settings ss
WHERE bs.setting_key = 'primary'
  AND ss.setting_key = 'primary'
  AND bs.shipping_setting_id IS NULL;

INSERT INTO public.categories (name, slug, description, display_order, is_active, is_seed_data)
VALUES
  ('Ice Creams', 'ice-creams', 'Classic and seasonal ice cream scoops and tubs (Dev Seed).', 1, true, true),
  ('Cakes', 'cakes', 'Celebration, birthday and customized dessert cakes (Dev Seed).', 2, true, true),
  ('Mini Cakes', 'mini-cakes', 'Personal-sized and small celebration cakes (Dev Seed).', 3, true, true),
  ('Sundaes', 'sundaes', 'Layered ice cream sundaes with sauces and toppings (Dev Seed).', 4, true, true),
  ('Milkshakes', 'milkshakes', 'Thick blended ice cream milkshakes (Dev Seed).', 5, true, true),
  ('Waffles', 'waffles', 'Warm crispy waffles with dessert toppings (Dev Seed).', 6, true, true),
  ('Brownies', 'brownies', 'Rich chocolate fudge and classic brownies (Dev Seed).', 7, true, true),
  ('Dessert Combos', 'dessert-combos', 'Curated dessert pairings for couples, families and parties (Dev Seed).', 8, true, true),
  ('Gift Boxes', 'gift-boxes', 'Celebration and custom dessert gift boxes (Dev Seed).', 9, true, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.flavours (name, category_scope, is_active, is_seed_data)
VALUES
  ('Chocolate', 'general', true, true),
  ('Vanilla', 'general', true, true),
  ('Strawberry', 'general', true, true),
  ('Mango', 'ice_cream', true, true),
  ('Butterscotch', 'ice_cream', true, true),
  ('Mint Chocolate Chip', 'ice_cream', true, true),
  ('Cookies and Cream', 'ice_cream', true, true),
  ('Black Forest', 'cake', true, true),
  ('Red Velvet', 'cake', true, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.sizes (name, display_order, is_active, is_seed_data)
VALUES
  ('Small', 1, true, true),
  ('Medium', 2, true, true),
  ('Large', 3, true, true),
  ('Family Pack', 4, true, true),
  ('500g Cake', 5, true, true),
  ('1kg Cake', 6, true, true)
ON CONFLICT (name) DO NOTHING;

WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id, name, slug, sku, description, mrp, base_price, sale_price,
  stock_quantity, min_stock_level, availability_status, is_active, is_featured, is_seed_data
)
SELECT
  cat.id, p.name, p.slug, p.sku, p.description, p.base_price, p.base_price, p.sale_price,
  20, 5, 'in_stock', true, p.is_featured, true
FROM (
  VALUES
    ('ice-creams', 'Classic Belgian Chocolate Scoop', 'classic-belgian-chocolate-scoop', 'SB-DEV-IC-001', 'Sample dev seed item: Rich chocolate ice cream scoop.', 120.00, NULL::numeric, true),
    ('ice-creams', 'Alphonso Mango Ice Cream', 'alphonso-mango-ice-cream', 'SB-DEV-IC-002', 'Sample dev seed item: Mango ice cream.', 130.00, 115.00, true),
    ('cakes', 'Signature Chocolate Birthday Cake', 'signature-chocolate-birthday-cake', 'SB-DEV-CK-001', 'Sample dev seed item: Customizable celebration cake.', 650.00, NULL::numeric, true),
    ('mini-cakes', 'Red Velvet Mini Cake', 'red-velvet-mini-cake', 'SB-DEV-MC-001', 'Sample dev seed item: Individual celebration mini cake.', 260.00, NULL::numeric, false),
    ('sundaes', 'Build Your Own Hot Fudge Sundae', 'build-your-own-hot-fudge-sundae', 'SB-DEV-SN-001', 'Sample dev seed item: Customizable sundae with toppings & sauces.', 210.00, 189.00, true),
    ('milkshakes', 'Oreo Crumble Thick Shake', 'oreo-crumble-thick-shake', 'SB-DEV-MS-001', 'Sample dev seed item: Creamy cookies & cream shake.', 180.00, NULL::numeric, false),
    ('waffles', 'Warm Nutella Crunch Waffle', 'warm-nutella-crunch-waffle', 'SB-DEV-WF-001', 'Sample dev seed item: Fresh waffle drizzled with hazelnut spread.', 220.00, NULL::numeric, true),
    ('brownies', 'Walnut Fudge Brownie', 'walnut-fudge-brownie', 'SB-DEV-BR-001', 'Sample dev seed item: Dense chocolate fudge brownie.', 140.00, NULL::numeric, false),
    ('dessert-combos', 'Ice Cream & Waffle Combo', 'ice-cream-and-waffle-combo', 'SB-DEV-CB-001', 'Sample dev seed item: Warm waffle paired with ice cream scoop.', 320.00, 290.00, true),
    ('gift-boxes', 'Celebration Dessert Gift Box', 'celebration-dessert-gift-box', 'SB-DEV-GB-001', 'Sample dev seed item: Assorted celebratory treats box.', 550.00, NULL::numeric, false)
) AS p(cat_slug, name, slug, sku, description, base_price, sale_price, is_featured)
JOIN cat ON cat.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- Backfill seed products that had stock_quantity=0 from earlier schema upgrades while marked in_stock
UPDATE public.products
SET stock_quantity = 20,
    min_stock_level = coalesce(min_stock_level, 5),
    availability_status = 'in_stock'
WHERE is_seed_data = true
  AND stock_quantity = 0
  AND availability_status = 'in_stock';

INSERT INTO public.customization_groups (name, description, selection_type, is_required, min_selections, max_selections, is_active, is_seed_data)
VALUES
  ('Sundae Toppings', 'Choose crunchy or fruity toppings (Dev Seed).', 'multiple', false, 0, 4, true, true),
  ('Sundae Sauces', 'Pick warm or chilled drizzle sauces (Dev Seed).', 'multiple', false, 0, 2, true, true),
  ('Cake Decoration', 'Select celebration decoration style (Dev Seed).', 'single', false, 0, 1, true, true),
  ('Birthday Message', 'Custom cake inscription text (Dev Seed).', 'text', false, 0, 1, true, true),
  ('Additional Ingredients', 'Optional extra scoops, nuts, or waffle add-ons (Dev Seed).', 'multiple', false, 0, 3, true, true)
ON CONFLICT (name) DO NOTHING;

WITH grp AS (
  SELECT id, name FROM public.customization_groups
)
INSERT INTO public.customization_options (group_id, name, additional_charge, is_active, display_order, is_seed_data)
SELECT grp.id, o.opt_name, o.charge, true, o.ord, true
FROM (
  VALUES
    ('Sundae Toppings', 'Roasted Almonds', 30.00, 1),
    ('Sundae Toppings', 'Choco Chips', 20.00, 2),
    ('Sundae Toppings', 'Rainbow Sprinkles', 15.00, 3),
    ('Sundae Sauces', 'Hot Chocolate Fudge', 25.00, 1),
    ('Sundae Sauces', 'Salted Caramel', 25.00, 2),
    ('Cake Decoration', 'Classic Rosette Piping', 50.00, 1),
    ('Cake Decoration', 'Fresh Berry & Gold Dust', 120.00, 2),
    ('Additional Ingredients', 'Extra Waffle Crisp', 35.00, 1),
    ('Additional Ingredients', 'Whipped Cream Swirl', 20.00, 2)
) AS o(grp_name, opt_name, charge, ord)
JOIN grp ON grp.name = o.grp_name
ON CONFLICT (group_id, name) DO NOTHING;


INSERT INTO public.role_permissions (role_name, display_name, description, permissions)
VALUES
  ('admin', 'Administrator', 'Full system access across all modules and settings.',
   '["dashboard.view","orders.view","orders.confirm","kitchen.view","kitchen.update","delivery.view","delivery.update","delivery.assign","inventory.view","inventory.adjust","support.view","support.manage","tasks.view","tasks.manage","reports.view","staff.view","staff.manage"]'::jsonb),
  ('manager', 'Manager', 'Monitors store operations, staff, kitchen, delivery, inventory, and reports.',
   '["dashboard.view","orders.view","orders.confirm","kitchen.view","kitchen.update","delivery.view","delivery.assign","inventory.view","inventory.adjust","support.view","support.manage","tasks.view","tasks.manage","reports.view","staff.view"]'::jsonb),
  ('order_staff', 'Order Staff', 'Reviews incoming orders, confirms orders, and coordinates kitchen & delivery.',
   '["dashboard.view","orders.view","orders.confirm","kitchen.view","delivery.assign","inventory.view","support.view","support.manage","tasks.view"]'::jsonb),
  ('kitchen_staff', 'Kitchen Staff', 'Views preparation queue and customizations, and marks orders Ready for Delivery.',
   '["dashboard.view","kitchen.view","kitchen.update","inventory.view","tasks.view"]'::jsonb),
  ('delivery_staff', 'Delivery Staff', 'Views assigned deliveries and updates delivery status.',
   '["dashboard.view","delivery.view","delivery.update","tasks.view"]'::jsonb)
ON CONFLICT (role_name) DO NOTHING;

-- =============================================================================
-- SECTION 18: SCHEMA CACHE RELOAD & READ-ONLY VERIFICATION QUERIES
-- =============================================================================
-- Reload PostgREST schema cache so new columns & foreign keys resolve immediately.
NOTIFY pgrst, 'reload schema';

-- Run these after execution to verify tables, foreign keys, RLS, policies & buckets.
SELECT
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables_count,
  (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true) AS rls_enabled_tables_count,
  (SELECT count(*) FROM pg_policies WHERE schemaname = 'public') AS rls_policies_count,
  (SELECT count(*) FROM pg_constraint WHERE conname IN ('categories_parent_id_fkey', 'products_category_id_fkey', 'products_subcategory_id_fkey', 'products_tax_rule_id_fkey')) AS category_fk_count,
  (SELECT count(*) FROM storage.buckets WHERE id IN ('product-images', 'category-images', 'promotional-images', 'banner-images', 'brand-logo')) AS storage_buckets_count;
