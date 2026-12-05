import { STORAGE_BUCKETS, supabase } from '../lib/supabase';
import { normalizeSku } from '../utils/formatters';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';
import { deleteImage, uploadImage } from './storageService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listProducts({ search = '', categoryId = '', status = '', page = 1, pageSize = 10 } = {}) {
  ensureClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('products')
    .select(
      `
      *,
      categories:categories!products_category_id_fkey (id, name),
      subcategories:categories!products_subcategory_id_fkey (id, name),
      tax_rules:tax_rules!products_tax_rule_id_fkey (id, name, cgst_rate, sgst_rate, igst_rate),
      product_images (id, storage_path, image_url, alt_text, display_order, is_primary)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);
  }
  if (categoryId) {
    query = query.or(`category_id.eq.${categoryId},subcategory_id.eq.${categoryId}`);
  }
  if (status === 'active') query = query.eq('is_active', true);
  if (status === 'inactive') query = query.eq('is_active', false);
  if (['in_stock', 'low_stock', 'out_of_stock', 'discontinued'].includes(status)) {
    query = query.eq('availability_status', status);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load products.'));
  const items = (data || []).map((p) => ({
    ...p,
    product_images: (p.product_images || []).sort((a, b) => a.display_order - b.display_order),
  }));
  return { items, total: count ?? 0 };
}

export async function listAllProductsBrief() {
  ensureClient();
  const { data, error } = await supabase
    .from('products')
    .select('id, name, sku, base_price, sale_price, is_active')
    .order('name', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load products list.'));
  return data || [];
}

export async function saveProduct(payload, id = null) {
  ensureClient();
  if (payload.subcategory_id) {
    const { data: subcat, error: subErr } = await supabase
      .from('categories')
      .select('id, parent_id')
      .eq('id', payload.subcategory_id)
      .maybeSingle();
    if (subErr) throw new Error(sanitizeErrorMessage(subErr, 'Failed to verify subcategory.'));
    if (!subcat || subcat.parent_id !== payload.category_id) {
      throw new Error('Selected subcategory does not belong to the chosen main category.');
    }
  }

  const basePrice = Number(payload.base_price);
  const salePrice =
    payload.sale_price !== '' && payload.sale_price !== null && payload.sale_price !== undefined
      ? Number(payload.sale_price)
      : null;
  const mrp =
    payload.mrp !== '' && payload.mrp !== null && payload.mrp !== undefined
      ? Number(payload.mrp)
      : basePrice;

  const effectiveSelling = salePrice ?? basePrice;
  const discountAmount = mrp > effectiveSelling ? Number((mrp - effectiveSelling).toFixed(2)) : 0;
  const discountPercent = mrp > 0 && discountAmount > 0 ? Number(((discountAmount / mrp) * 100).toFixed(2)) : 0;

  const stockQty = Number(payload.stock_quantity ?? 0);
  const minStock = Number(payload.min_stock_level ?? 5);
  const trackInventory = payload.track_inventory !== false;

  let availabilityStatus = payload.availability_status || 'in_stock';
  if (availabilityStatus !== 'discontinued' && trackInventory) {
    if (stockQty <= 0) availabilityStatus = 'out_of_stock';
    else if (stockQty <= minStock) availabilityStatus = 'low_stock';
    else availabilityStatus = 'in_stock';
  }

  const row = {
    category_id: payload.category_id,
    subcategory_id: payload.subcategory_id || null,
    tax_rule_id: payload.tax_rule_id || null,
    name: payload.name.trim(),
    slug: payload.slug.trim().toLowerCase(),
    sku: normalizeSku(payload.sku),
    description: payload.description?.trim() || null,
    mrp,
    base_price: basePrice,
    sale_price: salePrice,
    discount_amount: discountAmount,
    discount_percent: discountPercent,
    stock_quantity: stockQty,
    min_stock_level: minStock,
    track_inventory: trackInventory,
    availability_status: availabilityStatus,
    is_active: Boolean(payload.is_active),
    is_featured: Boolean(payload.is_featured),
    is_seed_data: false,
  };

  if (id) {
    const { data, error } = await supabase.from('products').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update product.'));
    await logAdminActivity({ action: 'product_updated', entityType: 'product', entityId: data.id, entityLabel: data.name });
    return data;
  }

  const { data, error } = await supabase.from('products').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create product.'));
  await logAdminActivity({ action: 'product_created', entityType: 'product', entityId: data.id, entityLabel: data.name });
  return data;
}

export async function toggleProductActive(id, isActive) {
  ensureClient();
  const { data, error } = await supabase
    .from('products')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update product status.'));
  await logAdminActivity({
    action: isActive ? 'product_activated' : 'product_deactivated',
    entityType: 'product',
    entityId: id,
    entityLabel: data.name,
  });
  return data;
}

export async function deleteProduct(product) {
  ensureClient();
  const { count, error: refErr } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', product.id);

  if (refErr) throw new Error(sanitizeErrorMessage(refErr, 'Failed to verify order references.'));
  if ((count ?? 0) > 0) {
    throw new Error(
      `Cannot delete "${product.name}" because it appears in ${count} historical order item(s). Deactivate the product instead to preserve order records.`
    );
  }

  const images = product.product_images || [];
  const { error } = await supabase.from('products').delete().eq('id', product.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete product.'));

  for (const img of images) {
    if (img.storage_path) {
      await deleteImage(STORAGE_BUCKETS.PRODUCT_IMAGES, img.storage_path).catch(() => {});
    }
  }
  await logAdminActivity({ action: 'product_deleted', entityType: 'product', entityId: product.id, entityLabel: product.name });
}

export async function addProductImage(productId, file, { altText = '', isPrimary = false, displayOrder = 0 } = {}) {
  ensureClient();
  const { path, publicUrl } = await uploadImage(STORAGE_BUCKETS.PRODUCT_IMAGES, file, productId);

  if (isPrimary) {
    await supabase.from('product_images').update({ is_primary: false }).eq('product_id', productId);
  }

  const { data, error } = await supabase
    .from('product_images')
    .insert({
      product_id: productId,
      storage_path: path,
      image_url: publicUrl,
      alt_text: altText.trim() || null,
      is_primary: isPrimary,
      display_order: displayOrder,
    })
    .select()
    .single();

  if (error) {
    await deleteImage(STORAGE_BUCKETS.PRODUCT_IMAGES, path).catch(() => {});
    throw new Error(sanitizeErrorMessage(error, 'Failed to save product image record.'));
  }

  return data;
}

export async function setPrimaryProductImage(productId, imageId) {
  ensureClient();
  const { error: resetErr } = await supabase
    .from('product_images')
    .update({ is_primary: false })
    .eq('product_id', productId);
  if (resetErr) throw new Error(sanitizeErrorMessage(resetErr, 'Failed to update primary image.'));

  const { error } = await supabase
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to set primary image.'));
}

export async function updateProductImageOrders(images = []) {
  ensureClient();
  await Promise.all(
    images.map((img, index) =>
      supabase.from('product_images').update({ display_order: index }).eq('id', img.id)
    )
  );
}

export async function removeProductImage(image) {
  ensureClient();
  const { error } = await supabase.from('product_images').delete().eq('id', image.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete image record.'));
  if (image.storage_path) {
    await deleteImage(STORAGE_BUCKETS.PRODUCT_IMAGES, image.storage_path).catch(() => {});
  }
}
