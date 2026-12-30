import { supabase } from '../../lib/supabase';
import { sanitizeErrorMessage } from '../../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check client/.env.');
}

export async function validateCoupon(code, subtotal) {
  ensureClient();
  const { data, error } = await supabase.rpc('validate_coupon_for_cart', {
    p_code: code,
    p_subtotal: subtotal,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to validate coupon code.'));
  return data;
}

export async function placeCustomerOrder(payload) {
  ensureClient();
  const { data, error } = await supabase.rpc('place_customer_order', {
    p_payload: payload ?? {},
  });

  if (error) {
    if (import.meta.env?.DEV) {
      console.error('[checkoutService] place_customer_order failed:', error.code, error.message);
    }
    const rawMsg = String(error.message || '');
    if (
      error.code === 'PGRST202' ||
      rawMsg.includes('gen_random_bytes') ||
      rawMsg.includes('does not exist')
    ) {
      throw new Error(
        'Checkout service is being updated. Please try again shortly or contact store support.'
      );
    }
    throw new Error(
      sanitizeErrorMessage(error, 'Unable to place your order. Please review your details and try again.')
    );
  }
  return data;
}

export function getRazorpayPublicKey(serverKeyId = '') {
  const envKey = (import.meta.env?.VITE_RAZORPAY_KEY_ID || '').trim();
  return envKey || String(serverKeyId || '').trim();
}

async function extractFunctionError(error, fallback) {
  if (error?.context && typeof error.context.json === 'function') {
    try {
      const body = await error.context.json();
      if (body?.error) return body.error;
      if (body?.message) return body.message;
    } catch {
      // Ignore JSON parse failure
    }
  }
  const msg = error?.message || '';
  if (
    error?.name === 'FunctionsFetchError' ||
    msg.includes('Failed to send a request to the Edge Function')
  ) {
    return 'Unable to reach the Razorpay payment service (Supabase Edge Function is not deployed or blocked by CORS/network). Please deploy create-razorpay-order and verify-razorpay-payment.';
  }
  return msg || fallback;
}

async function getAuthHeaders() {
  if (!supabase?.auth?.getSession) return {};
  let { data } = await supabase.auth.getSession();
  let session = data?.session;
  const expiresAtMs = (session?.expires_at || 0) * 1000;
  if ((!session?.access_token || (expiresAtMs && expiresAtMs < Date.now() + 30_000)) && supabase.auth.refreshSession) {
    const refreshed = await supabase.auth.refreshSession();
    session = refreshed?.data?.session || session;
  }
  const token = session?.access_token;
  if (!token) {
    throw new Error('Your session has expired. Please sign in again to continue checkout.');
  }
  return { Authorization: `Bearer ${token}` };
}

export async function createRazorpayOrder({ orderPayload = null, orderId = null }) {
  ensureClient();
  const headers = await getAuthHeaders();
  const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
    body: orderId ? { order_id: orderId } : { order_payload: orderPayload },
    headers,
  });
  if (error) {
    throw new Error(await extractFunctionError(error, 'Unable to initialize Razorpay checkout.'));
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function verifyRazorpayPayment(payload) {
  ensureClient();
  const headers = await getAuthHeaders();
  const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
    body: payload,
    headers,
  });
  if (error) {
    throw new Error(await extractFunctionError(error, 'Payment verification failed.'));
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function getCustomerOrderInvoice(orderId) {
  ensureClient();
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function getOrderDetailsByNumber(orderNumber) {
  if (!supabase || !orderNumber) return null;
  const { data: order, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('order_number', orderNumber)
    .maybeSingle();
  if (error || !order) return null;

  const { data: invoice } = await supabase
    .from('invoices')
    .select('*')
    .eq('order_id', order.id)
    .maybeSingle();

  return { order, invoice: invoice || null };
}

export async function trackGuestOrder(orderNumber, contact) {
  ensureClient();
  const { data, error } = await supabase.rpc('track_guest_order', {
    p_order_number: orderNumber,
    p_contact: contact,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to look up order status.'));
  return data;
}
