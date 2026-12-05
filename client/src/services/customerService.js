import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listCustomers({ search = '', page = 1, pageSize = 10 } = {}) {
  ensureClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('customers')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load customers.'));
  return { items: data || [], total: count ?? 0 };
}

export async function getCustomerDetails(customerId) {
  ensureClient();
  const [customerRes, addressesRes, ordersRes] = await Promise.all([
    supabase.from('customers').select('*').eq('id', customerId).single(),
    supabase
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', customerId)
      .order('is_default', { ascending: false }),
    supabase
      .from('orders')
      .select('id, order_number, status, payment_status, total_amount, placed_at')
      .eq('customer_id', customerId)
      .order('placed_at', { ascending: false }),
  ]);

  if (customerRes.error) throw new Error(sanitizeErrorMessage(customerRes.error, 'Failed to load customer.'));
  if (addressesRes.error) throw new Error(sanitizeErrorMessage(addressesRes.error, 'Failed to load customer addresses.'));
  if (ordersRes.error) throw new Error(sanitizeErrorMessage(ordersRes.error, 'Failed to load customer orders.'));

  return {
    customer: customerRes.data,
    addresses: addressesRes.data || [],
    orders: ordersRes.data || [],
  };
}
