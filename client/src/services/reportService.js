import { supabase } from '../lib/supabase';
import { isValidSaleOrder, summarizeOrdersForReport } from '../utils/orderTransitions';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function getReportsData({ dateFrom = '', dateTo = '' } = {}) {
  ensureClient();

  let ordersQuery = supabase
    .from('orders')
    .select('id, order_number, status, payment_status, total_amount, placed_at')
    .order('placed_at', { ascending: false });

  if (dateFrom) {
    ordersQuery = ordersQuery.gte('placed_at', new Date(`${dateFrom}T00:00:00`).toISOString());
  }
  if (dateTo) {
    ordersQuery = ordersQuery.lte('placed_at', new Date(`${dateTo}T23:59:59.999`).toISOString());
  }

  const { data: orders, error: ordersErr } = await ordersQuery;
  if (ordersErr) throw new Error(sanitizeErrorMessage(ordersErr, 'Failed to load orders for report.'));

  const safeOrders = orders || [];
  const summary = summarizeOrdersForReport(safeOrders);

  const validOrderIds = safeOrders.filter(isValidSaleOrder).map((o) => o.id);
  let productPerformance = [];

  if (validOrderIds.length > 0) {
    const { data: items, error: itemsErr } = await supabase
      .from('order_items')
      .select('product_id, product_name_snapshot, quantity, line_total, order_id')
      .in('order_id', validOrderIds);

    if (itemsErr) throw new Error(sanitizeErrorMessage(itemsErr, 'Failed to load product performance.'));

    const grouped = new Map();
    for (const item of items || []) {
      const key = item.product_id || item.product_name_snapshot;
      const existing = grouped.get(key) || {
        product_id: item.product_id,
        product_name: item.product_name_snapshot,
        units_sold: 0,
        total_revenue: 0,
        orderIds: new Set(),
      };
      existing.units_sold += Number(item.quantity || 0);
      existing.total_revenue += Number(item.line_total || 0);
      existing.orderIds.add(item.order_id);
      grouped.set(key, existing);
    }

    productPerformance = Array.from(grouped.values())
      .map((row) => ({
        product_id: row.product_id,
        product_name: row.product_name,
        units_sold: row.units_sold,
        total_revenue: row.total_revenue,
        order_count: row.orderIds.size,
      }))
      .sort((a, b) => b.units_sold - a.units_sold);
  }

  return {
    summary,
    productPerformance,
  };
}
