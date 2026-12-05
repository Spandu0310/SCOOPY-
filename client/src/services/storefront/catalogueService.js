import { supabase } from '../../lib/supabase';
import { getProductAvailability } from '../../utils/availability';
import { sanitizeErrorMessage } from '../../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check client/.env.');
}

const PRODUCT_LIST_SELECT = `
  id, name, slug, sku, short_description, description,
  mrp, base_price, sale_price, discount_amount, discount_percent,
  stock_quantity, min_stock_level, track_inventory, availability_status,
  is_active, is_featured, created_at,
  category_id, subcategory_id, tax_rule_id,
  categories:categories!products_category_id_fkey(id, name, slug),
  subcategories:categories!products_subcategory_id_fkey(id, name, slug),
  tax_rules:tax_rules!products_tax_rule_id_fkey(id, name, cgst_rate, sgst_rate, igst_rate, is_tax_inclusive),
  product_images(id, image_url, alt_text, is_primary, display_order),
  product_variants(id, flavour_id, size_id, variant_label, price_difference, is_available, display_order, image_url, flavours(id, name), sizes(id, name))
`;

export async function listActiveCategories() {
  ensureClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, parent_id, name, slug, description, image_url, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load categories.'));

  const all = data || [];
  const mainCategories = all.filter((c) => !c.parent_id);
  const subcategories = all.filter((c) => Boolean(c.parent_id));

  return {
    all,
    mainCategories,
    subcategories,
  };
}

export async function listActiveFlavoursAndSizes() {
  ensureClient();
  const [flavoursRes, sizesRes] = await Promise.all([
    supabase.from('flavours').select('id, name, category_scope').eq('is_active', true).order('name'),
    supabase.from('sizes').select('id, name, display_order').eq('is_active', true).order('display_order'),
  ]);

  if (flavoursRes.error) throw new Error(sanitizeErrorMessage(flavoursRes.error, 'Failed to load flavours.'));
  if (sizesRes.error) throw new Error(sanitizeErrorMessage(sizesRes.error, 'Failed to load sizes.'));

  return {
    flavours: flavoursRes.data || [],
    sizes: sizesRes.data || [],
  };
}

export async function listProducts({
  search = '',
  categoryId = '',
  subcategoryId = '',
  featuredOnly = false,
  inStockOnly = false,
  minPrice = '',
  maxPrice = '',
  flavourId = '',
  sizeId = '',
  sortBy = 'featured',
  page = 1,
  pageSize = 12,
} = {}) {
  ensureClient();

  let query = supabase
    .from('products')
    .select(PRODUCT_LIST_SELECT)
    .eq('is_active', true)
    .neq('availability_status', 'discontinued');

  if (categoryId) query = query.eq('category_id', categoryId);
  if (subcategoryId) query = query.eq('subcategory_id', subcategoryId);
  if (featuredOnly) query = query.eq('is_featured', true);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
  }

  if (sortBy === 'newest') {
    query = query.order('created_at', { ascending: false });
  } else if (sortBy === 'price_asc') {
    query = query.order('base_price', { ascending: true });
  } else if (sortBy === 'price_desc') {
    query = query.order('base_price', { ascending: false });
  } else {
    query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load products.'));

  let items = (data || []).map((p) => {
    const images = [...(p.product_images || [])].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || (a.display_order || 0) - (b.display_order || 0)
    );
    const variants = [...(p.product_variants || [])]
      .filter((v) => v.is_available !== false)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

    return {
      ...p,
      product_images: images,
      product_variants: variants,
      primaryImage: images[0]?.image_url || null,
      effectivePrice: Number(p.sale_price ?? p.base_price ?? 0),
    };
  });

  if (inStockOnly) {
    items = items.filter((p) => getProductAvailability(p).canPurchase);
  }
  if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    items = items.filter((p) => p.effectivePrice >= Number(minPrice));
  }
  if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    items = items.filter((p) => p.effectivePrice <= Number(maxPrice));
  }
  if (flavourId) {
    items = items.filter((p) => p.product_variants.some((v) => v.flavour_id === flavourId));
  }
  if (sizeId) {
    items = items.filter((p) => p.product_variants.some((v) => v.size_id === sizeId));
  }

  if (sortBy === 'price_asc') {
    items.sort((a, b) => a.effectivePrice - b.effectivePrice);
  } else if (sortBy === 'price_desc') {
    items.sort((a, b) => b.effectivePrice - a.effectivePrice);
  }

  const total = items.length;
  const start = Math.max(0, (page - 1) * pageSize);
  const paginated = items.slice(start, start + pageSize);

  return {
    items: paginated,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProductBySlug(slug) {
  ensureClient();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_LIST_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load product details.'));
  if (!data) return null;

  const { data: pcgData, error: pcgErr } = await supabase
    .from('product_customization_groups')
    .select(`
      display_order,
      customization_groups (
        id, name, description, selection_type, is_required, min_selections, max_selections, is_active,
        customization_options (id, name, additional_charge, is_active, display_order)
      )
    `)
    .eq('product_id', data.id)
    .order('display_order', { ascending: true });

  if (pcgErr) throw new Error(sanitizeErrorMessage(pcgErr, 'Failed to load product customizations.'));

  const customizationGroups = (pcgData || [])
    .map((row) => row.customization_groups)
    .filter((g) => g && g.is_active)
    .map((g) => ({
      ...g,
      customization_options: [...(g.customization_options || [])]
        .filter((o) => o.is_active)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
    }));

  const images = [...(data.product_images || [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || (a.display_order || 0) - (b.display_order || 0)
  );
  const variants = [...(data.product_variants || [])]
    .filter((v) => v.is_available !== false)
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  return {
    ...data,
    product_images: images,
    product_variants: variants,
    primaryImage: images[0]?.image_url || null,
    customizationGroups,
  };
}

export async function listApprovedReviews(productId = null, limit = 12) {
  ensureClient();
  let query = supabase
    .from('reviews')
    .select('id, product_id, rating, title, comment, is_verified_purchase, created_at, products(id, name, slug)')
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (productId) {
    query = query.eq('product_id', productId);
  }

  const { data, error } = await query;
  if (error) {
    // Gracefully return [] if reviews table is not yet created
    return [];
  }
  return data || [];
}
