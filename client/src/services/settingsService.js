import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function getBusinessSettings() {
  ensureClient();
  const { data, error } = await supabase
    .from('business_settings')
    .select('*')
    .eq('setting_key', 'primary')
    .maybeSingle();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load business settings.'));
  return data;
}

export async function saveBusinessSettings(payload) {
  ensureClient();
  const row = {
    setting_key: 'primary',
    business_name: payload.business_name.trim(),
    tagline: payload.tagline?.trim() || 'Every Scoop, A Little Happiness!',
    website_title: payload.website_title?.trim() || 'Scoopy Bliss — Ice Creams & Desserts',
    logo_url: payload.logo_url || null,
    logo_path: payload.logo_path || null,
    contact_email: payload.contact_email?.trim() || null,
    contact_phone: payload.contact_phone?.trim() || null,
    gstin: payload.gstin?.trim() || null,
    support_hours: payload.support_hours?.trim() || null,
    currency: payload.currency?.trim() || 'INR',
    operating_country: payload.operating_country?.trim() || 'India',
    operating_state: payload.operating_state?.trim() || 'Karnataka',
    operating_city: payload.operating_city?.trim() || null,
    store_address: payload.store_address?.trim() || null,
    store_description: payload.store_description?.trim() || null,
    default_tax_rule_id: payload.default_tax_rule_id || null,
    shipping_setting_id: payload.shipping_setting_id || null,
    is_open_for_orders: Boolean(payload.is_open_for_orders),
    cod_enabled: Boolean(payload.cod_enabled),
    newsletter_enabled: Boolean(payload.newsletter_enabled),
    gst_enabled: Boolean(payload.gst_enabled),
    gst_registration_status: payload.gst_registration_status || 'unregistered',
    razorpay_enabled: Boolean(payload.razorpay_enabled),
    razorpay_mode: payload.razorpay_mode || 'test',
    enabled_payment_methods: Array.isArray(payload.enabled_payment_methods)
      ? payload.enabled_payment_methods
      : ['upi', 'card', 'netbanking', 'wallet'],
    invoice_prefix: payload.invoice_prefix?.trim() || 'SB-INV',
    invoice_next_seq: Math.max(1, Number(payload.invoice_next_seq || 1)),
    invoice_footer: payload.invoice_footer?.trim() || null,
    customer_invoice_download_enabled: payload.customer_invoice_download_enabled !== false,
    notification_settings: payload.notification_settings || {},
  };

  const { data, error } = await supabase
    .from('business_settings')
    .upsert(row, { onConflict: 'setting_key' })
    .select()
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to save business settings.'));
  await logAdminActivity({
    action: 'business_settings_updated',
    entityType: 'settings',
    entityId: data.id,
    entityLabel: data.business_name,
  });
  return data;
}

export async function getShippingSettings() {
  ensureClient();
  const { data, error } = await supabase
    .from('shipping_settings')
    .select('*')
    .eq('setting_key', 'primary')
    .maybeSingle();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load shipping settings.'));
  return data;
}

export async function saveShippingSettings(payload) {
  ensureClient();
  const pincodes = Array.isArray(payload.serviceable_pincodes)
    ? payload.serviceable_pincodes
    : String(payload.serviceable_pincodes || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const zones = Array.isArray(payload.delivery_zones)
    ? payload.delivery_zones
    : String(payload.delivery_zones || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const slots = Array.isArray(payload.delivery_slots)
    ? payload.delivery_slots
    : String(payload.delivery_slots || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const row = {
    setting_key: 'primary',
    delivery_fee:
      payload.delivery_fee !== '' && payload.delivery_fee !== null && payload.delivery_fee !== undefined
        ? Number(payload.delivery_fee)
        : null,
    free_delivery_threshold:
      payload.free_delivery_threshold !== '' &&
      payload.free_delivery_threshold !== null &&
      payload.free_delivery_threshold !== undefined
        ? Number(payload.free_delivery_threshold)
        : null,
    coverage_area: payload.coverage_area?.trim() || null,
    delivery_notes: payload.delivery_notes?.trim() || null,
    is_delivery_enabled: Boolean(payload.is_delivery_enabled),
    is_pickup_enabled: Boolean(payload.is_pickup_enabled),
    serviceable_pincodes: pincodes,
    delivery_zones: zones,
    estimated_delivery_time: payload.estimated_delivery_time?.trim() || null,
    delivery_slots: slots,
    delivery_method: payload.delivery_method || 'insulated_local',
  };

  const { data, error } = await supabase
    .from('shipping_settings')
    .upsert(row, { onConflict: 'setting_key' })
    .select()
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to save shipping settings.'));
  await logAdminActivity({
    action: 'shipping_settings_updated',
    entityType: 'shipping_settings',
    entityId: data.id,
    entityLabel: 'Primary Shipping Config',
  });
  return data;
}
