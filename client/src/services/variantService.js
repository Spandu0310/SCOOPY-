import { supabase } from '../lib/supabase';
import { normalizeSku } from '../utils/formatters';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listFlavours() {
  ensureClient();
  const { data, error } = await supabase.from('flavours').select('*').order('name', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load flavours.'));
  return data || [];
}

export async function saveFlavour(payload, id = null) {
  ensureClient();
  const row = {
    name: payload.name.trim(),
    category_scope: payload.category_scope || 'general',
    is_active: Boolean(payload.is_active),
    is_seed_data: false,
  };
  if (id) {
    const { data, error } = await supabase.from('flavours').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update flavour.'));
    return data;
  }
  const { data, error } = await supabase.from('flavours').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create flavour.'));
  return data;
}

export async function deleteFlavour(id) {
  ensureClient();
  const { error } = await supabase.from('flavours').delete().eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete flavour.'));
}

export async function listSizes() {
  ensureClient();
  const { data, error } = await supabase
    .from('sizes')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load sizes.'));
  return data || [];
}

export async function saveSize(payload, id = null) {
  ensureClient();
  const row = {
    name: payload.name.trim(),
    display_order: Number(payload.display_order ?? 0),
    is_active: Boolean(payload.is_active),
    is_seed_data: false,
  };
  if (id) {
    const { data, error } = await supabase.from('sizes').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update size.'));
    return data;
  }
  const { data, error } = await supabase.from('sizes').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create size.'));
  return data;
}

export async function deleteSize(id) {
  ensureClient();
  const { error } = await supabase.from('sizes').delete().eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete size.'));
}

export async function listProductVariants(productId) {
  ensureClient();
  const { data, error } = await supabase
    .from('product_variants')
    .select('*, flavours(id, name), sizes(id, name)')
    .eq('product_id', productId)
    .order('display_order', { ascending: true })
    .order('variant_label', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load product variants.'));
  return data || [];
}

export async function saveProductVariant(payload, id = null) {
  ensureClient();
  const row = {
    product_id: payload.product_id,
    flavour_id: payload.flavour_id || null,
    size_id: payload.size_id || null,
    variant_label: payload.variant_label.trim(),
    sku: normalizeSku(payload.sku),
    price_difference: Number(payload.price_difference ?? 0),
    is_available: Boolean(payload.is_available),
    display_order: Number(payload.display_order ?? 0),
  };

  if (id) {
    const { data, error } = await supabase
      .from('product_variants')
      .update(row)
      .eq('id', id)
      .select('*, flavours(id, name), sizes(id, name)')
      .single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update product variant.'));
    return data;
  }
  const { data, error } = await supabase
    .from('product_variants')
    .insert(row)
    .select('*, flavours(id, name), sizes(id, name)')
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create product variant.'));
  return data;
}

export async function deleteProductVariant(id) {
  ensureClient();
  const { count, error: refErr } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('variant_id', id);
  if (refErr) throw new Error(sanitizeErrorMessage(refErr, 'Failed to verify variant references.'));
  if ((count ?? 0) > 0) {
    throw new Error('Cannot delete this variant because it is referenced in historical order items. Mark it unavailable instead.');
  }

  const { error } = await supabase.from('product_variants').delete().eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete variant.'));
}
