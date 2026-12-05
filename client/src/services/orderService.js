import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listOrders({ search = '', status = '', dateFrom = '', dateTo = '', page = 1, pageSize = 10 } = {}) {
  ensureClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('orders')
    .select('*', { count: 'exact' })
    .order('placed_at', { ascending: false })
    .range(from, to);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`order_number.ilike.%${q}%,customer_name_snapshot.ilike.%${q}%`);
  }
  if (status) {
    query = query.eq('status', status);
  }
  if (dateFrom) {
    query = query.gte('placed_at', new Date(`${dateFrom}T00:00:00`).toISOString());
  }
  if (dateTo) {
    query = query.lte('placed_at', new Date(`${dateTo}T23:59:59.999`).toISOString());
  }

  const { data, count, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load orders.'));
  return { items: data || [], total: count ?? 0 };
}

export async function getOrderDetails(orderId) {
  ensureClient();
  const [orderRes, itemsRes, historyRes, paymentsRes] = await Promise.all([
    supabase.from('orders').select('*').eq('id', orderId).single(),
    supabase.from('order_items').select('*').eq('order_id', orderId).order('created_at', { ascending: true }),
    supabase
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    supabase.from('payments').select('*').eq('order_id', orderId).order('created_at', { ascending: false }),
  ]);

  if (orderRes.error) throw new Error(sanitizeErrorMessage(orderRes.error, 'Failed to load order details.'));
  if (itemsRes.error) throw new Error(sanitizeErrorMessage(itemsRes.error, 'Failed to load order items.'));
  if (historyRes.error) throw new Error(sanitizeErrorMessage(historyRes.error, 'Failed to load order history.'));
  if (paymentsRes.error) throw new Error(sanitizeErrorMessage(paymentsRes.error, 'Failed to load order payments.'));

  return {
    order: orderRes.data,
    items: itemsRes.data || [],
    history: historyRes.data || [],
    payments: paymentsRes.data || [],
  };
}

export async function updateOrderStatus(orderId, toStatus, note = '') {
  ensureClient();
  const { data, error } = await supabase.rpc('transition_order_status', {
    p_order_id: orderId,
    p_to_status: toStatus,
    p_note: note?.trim() || null,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update order status.'));
  return data;
}
