import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listInventory({ search = '', stockFilter = '', page = 1, pageSize = 12 } = {}) {
  ensureClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('products')
    .select(
      'id, name, sku, stock_quantity, min_stock_level, track_inventory, availability_status, is_active, categories:category_id(name)',
      { count: 'exact' }
    )
    .order('stock_quantity', { ascending: true })
    .order('name', { ascending: true })
    .range(from, to);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%`);
  }
  if (stockFilter === 'out_of_stock') {
    query = query.or('availability_status.eq.out_of_stock,stock_quantity.eq.0');
  } else if (stockFilter === 'low_stock') {
    query = query.eq('availability_status', 'low_stock');
  } else if (stockFilter === 'in_stock') {
    query = query.eq('availability_status', 'in_stock');
  }

  const { data, count, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load inventory.'));
  return { items: data || [], total: count ?? 0 };
}

export async function adjustProductStock({ productId, quantityDelta, movementType, reason, note = '' }) {
  ensureClient();
  const { data, error } = await supabase.rpc('adjust_product_stock', {
    p_product_id: productId,
    p_quantity_delta: Number(quantityDelta),
    p_movement_type: movementType,
    p_reason: reason.trim(),
    p_note: note?.trim() || null,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to adjust stock.'));
  return data;
}

export async function listStockMovements({ productId = '', limit = 30 } = {}) {
  ensureClient();
  let query = supabase
    .from('stock_movements')
    .select('*, products:product_id(name, sku)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (productId) query = query.eq('product_id', productId);

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load stock movements.'));
  return data || [];
}

export async function updateMinStockLevel(productId, minLevel, productName) {
  ensureClient();
  const { data, error } = await supabase
    .from('products')
    .update({ min_stock_level: Number(minLevel) })
    .eq('id', productId)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update minimum stock level.'));

  await logAdminActivity({
    action: 'min_stock_updated',
    entityType: 'product',
    entityId: productId,
    entityLabel: productName,
    details: { min_stock_level: Number(minLevel) },
  });
  return data;
}
