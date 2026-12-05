import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function getDashboardData() {
  ensureClient();

  const [summaryRes, topProductsRes, recentOrdersRes, recentActivityRes] = await Promise.all([
    supabase.from('admin_dashboard_summary').select('*').maybeSingle(),
    supabase
      .from('admin_product_performance')
      .select('*')
      .order('units_sold', { ascending: false })
      .limit(5),
    supabase
      .from('orders')
      .select('id, order_number, customer_name_snapshot, status, payment_status, total_amount, placed_at')
      .order('placed_at', { ascending: false })
      .limit(5),
    supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  if (summaryRes.error) throw new Error(sanitizeErrorMessage(summaryRes.error, 'Failed to load dashboard summary.'));
  if (topProductsRes.error) throw new Error(sanitizeErrorMessage(topProductsRes.error, 'Failed to load product performance.'));
  if (recentOrdersRes.error) throw new Error(sanitizeErrorMessage(recentOrdersRes.error, 'Failed to load recent orders.'));

  return {
    summary: summaryRes.data || {
      total_products: 0,
      active_products: 0,
      inactive_products: 0,
      total_categories: 0,
      total_orders: 0,
      pending_orders: 0,
      completed_orders: 0,
      total_customers: 0,
      valid_sales_orders: 0,
      valid_sales_total: 0,
      low_stock_products: 0,
      out_of_stock_products: 0,
    },
    topProducts: topProductsRes.data || [],
    recentOrders: recentOrdersRes.data || [],
    recentActivity: recentActivityRes.error ? [] : recentActivityRes.data || [],
  };
}
