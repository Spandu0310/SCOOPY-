import { STORAGE_BUCKETS, supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';
import { deleteImage } from './storageService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listCoupons() {
  ensureClient();
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load coupons.'));
  return data || [];
}

export async function saveCoupon(payload, id = null) {
  ensureClient();
  const row = {
    code: payload.code.trim().toUpperCase(),
    description: payload.description?.trim() || null,
    discount_type: payload.discount_type,
    discount_value: Number(payload.discount_value),
    max_discount_amount:
      payload.max_discount_amount !== '' && payload.max_discount_amount !== null && payload.max_discount_amount !== undefined
        ? Number(payload.max_discount_amount)
        : null,
    min_order_amount: Number(payload.min_order_amount ?? 0),
    starts_at: payload.starts_at ? new Date(payload.starts_at).toISOString() : null,
    expires_at: payload.expires_at ? new Date(payload.expires_at).toISOString() : null,
    usage_limit:
      payload.usage_limit !== '' && payload.usage_limit !== null && payload.usage_limit !== undefined
        ? Number(payload.usage_limit)
        : null,
    is_active: Boolean(payload.is_active),
  };

  if (id) {
    const { data, error } = await supabase.from('coupons').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update coupon.'));
    await logAdminActivity({ action: 'coupon_updated', entityType: 'coupon', entityId: data.id, entityLabel: data.code });
    return data;
  }

  const { data, error } = await supabase.from('coupons').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create coupon.'));
  await logAdminActivity({ action: 'coupon_created', entityType: 'coupon', entityId: data.id, entityLabel: data.code });
  return data;
}

export async function toggleCouponActive(id, isActive) {
  ensureClient();
  const { data, error } = await supabase
    .from('coupons')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to toggle coupon.'));
  return data;
}

export async function deleteCoupon(coupon) {
  ensureClient();
  const { error } = await supabase.from('coupons').delete().eq('id', coupon.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete coupon.'));
  await logAdminActivity({ action: 'coupon_deleted', entityType: 'coupon', entityId: coupon.id, entityLabel: coupon.code });
}

export async function listPromotions() {
  ensureClient();
  const { data, error } = await supabase
    .from('promotions')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load promotions.'));
  return data || [];
}

export async function savePromotion(payload, id = null) {
  ensureClient();
  const row = {
    title: payload.title.trim(),
    promotion_type: payload.promotion_type || 'banner',
    description: payload.description?.trim() || null,
    badge_text: payload.badge_text?.trim() || null,
    image_url: payload.image_url || null,
    image_path: payload.image_path || null,
    discount_summary: payload.discount_summary?.trim() || null,
    starts_at: payload.starts_at ? new Date(payload.starts_at).toISOString() : null,
    expires_at: payload.expires_at ? new Date(payload.expires_at).toISOString() : null,
    display_order: Number(payload.display_order ?? 0),
    is_active: Boolean(payload.is_active),
  };

  if (id) {
    const { data, error } = await supabase.from('promotions').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update promotion.'));
    await logAdminActivity({ action: 'promotion_updated', entityType: 'promotion', entityId: data.id, entityLabel: data.title });
    return data;
  }

  const { data, error } = await supabase.from('promotions').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create promotion.'));
  await logAdminActivity({ action: 'promotion_created', entityType: 'promotion', entityId: data.id, entityLabel: data.title });
  return data;
}

export async function togglePromotionActive(id, isActive) {
  ensureClient();
  const { data, error } = await supabase
    .from('promotions')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to toggle promotion.'));
  return data;
}

export async function deletePromotion(promotion) {
  ensureClient();
  const { error } = await supabase.from('promotions').delete().eq('id', promotion.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete promotion.'));
  if (promotion.image_path) {
    await deleteImage(STORAGE_BUCKETS.PROMOTIONAL_IMAGES, promotion.image_path).catch(() => {});
  }
  await logAdminActivity({ action: 'promotion_deleted', entityType: 'promotion', entityId: promotion.id, entityLabel: promotion.title });
}
