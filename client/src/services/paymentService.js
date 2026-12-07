import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listAdminPayments({ search = '', status = '', dateFrom = '', dateTo = '' } = {}) {
  ensureClient();
  let query = supabase
    .from('payments')
    .select(`
      *,
      orders (id, order_number, customer_id, customer_name_snapshot, customer_email_snapshot, status, payment_status, total_amount)
    `)
    .order('created_at', { ascending: false })
    .limit(100);

  if (status) query = query.eq('status', status);
  if (dateFrom) query = query.gte('created_at', `${dateFrom}T00:00:00`);
  if (dateTo) query = query.lte('created_at', `${dateTo}T23:59:59`);

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load payment records.'));

  let items = data || [];
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.razorpay_order_id?.toLowerCase().includes(q) ||
        p.razorpay_payment_id?.toLowerCase().includes(q) ||
        p.orders?.order_number?.toLowerCase().includes(q) ||
        p.orders?.customer_name_snapshot?.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function listWebhookEvents(limit = 40) {
  ensureClient();
  const { data, error } = await supabase
    .from('razorpay_webhook_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return data || [];
}

export async function initiateRazorpayRefund({ paymentId, amountInr, reason }) {
  ensureClient();
  const { data, error } = await supabase.functions.invoke('refund-razorpay-payment', {
    body: { payment_id: paymentId, amount_inr: amountInr, reason },
  });
  if (error) throw new Error(error.message || 'Failed to initiate refund.');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function markCodCollected(orderId) {
  ensureClient();
  const { data, error } = await supabase.rpc('mark_cod_collected', { p_order_id: orderId });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to mark COD collected.'));
  return data;
}

export async function getOrGenerateOrderInvoice(orderId) {
  ensureClient();
  const { data: existing } = await supabase
    .from('invoices')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();
  if (existing) return existing;

  const { data, error } = await supabase.rpc('generate_order_invoice', { p_order_id: orderId });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to generate invoice.'));
  return data;
}
