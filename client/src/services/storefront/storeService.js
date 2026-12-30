import { supabase } from '../../lib/supabase';
import { sanitizeErrorMessage } from '../../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check client/.env.');
}

export const DEFAULT_STORE_CONFIG = {
  business: {
    business_name: 'Scoopy Bliss',
    tagline: 'Every Scoop, A Little Happiness!',
    website_title: 'Scoopy Bliss — Ice Creams & Desserts',
    logo_url: null,
    contact_email: null,
    contact_phone: null,
    gstin: null,
    support_hours: null,
    currency: 'INR',
    operating_country: 'India',
    operating_state: 'Karnataka',
    operating_city: null,
    store_address: null,
    store_description: 'Single-brand online ice cream and dessert store in Karnataka, India.',
    is_open_for_orders: false,
    cod_enabled: false,
    newsletter_enabled: false,
    razorpay_enabled: true,
    razorpay_mode: 'test',
  },
  shipping: {
    delivery_fee: null,
    free_delivery_threshold: null,
    coverage_area: null,
    delivery_notes: null,
    is_delivery_enabled: false,
    is_pickup_enabled: false,
  },
  default_tax_rule: null,
};

export async function getPublicStoreConfig() {
  if (!supabase) return DEFAULT_STORE_CONFIG;
  const { data, error } = await supabase.rpc('get_public_store_config');
  if (error) {
    // Graceful fallback to shipping_settings direct read if RPC is not yet deployed
    const { data: shipData } = await supabase
      .from('shipping_settings')
      .select('delivery_fee, free_delivery_threshold, coverage_area, delivery_notes, is_delivery_enabled, is_pickup_enabled')
      .eq('setting_key', 'primary')
      .maybeSingle();

    return {
      ...DEFAULT_STORE_CONFIG,
      shipping: shipData || DEFAULT_STORE_CONFIG.shipping,
    };
  }
  return data || DEFAULT_STORE_CONFIG;
}

export async function listActiveBanners(placement = null) {
  ensureClient();
  let query = supabase
    .from('banners')
    .select('id, title, subtitle, description, image_url, link_url, placement, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (placement) {
    query = query.eq('placement', placement);
  }

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load banners.'));
  return data || [];
}

export async function listActivePromotions() {
  ensureClient();
  const { data, error } = await supabase
    .from('promotions')
    .select('id, title, promotion_type, description, badge_text, image_url, discount_summary, starts_at, expires_at, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load promotions.'));
  return data || [];
}

export async function subscribeNewsletter(email) {
  ensureClient();
  const { data, error } = await supabase.rpc('subscribe_newsletter', { p_email: email });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to subscribe right now.'));
  return data;
}
