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
    p_payload: payload,
  });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to place your order. Please review your details and try again.'));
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
