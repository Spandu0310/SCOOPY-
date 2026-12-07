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

export async function createRazorpayOrder({ orderPayload = null, orderId = null }) {
  ensureClient();
  const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
    body: orderId ? { order_id: orderId } : { order_payload: orderPayload },
  });
  if (error) throw new Error(error.message || 'Unable to initialize Razorpay checkout.');
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function verifyRazorpayPayment(payload) {
  ensureClient();
  const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
    body: payload,
  });
  if (error) throw new Error(error.message || 'Payment verification failed.');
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

export async function trackGuestOrder(orderNumber, contact) {
  ensureClient();
  const { data, error } = await supabase.rpc('track_guest_order', {
    p_order_number: orderNumber,
    p_contact: contact,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to look up order status.'));
  return data;
}
