import { STORAGE_BUCKETS, supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';
import { deleteImage } from './storageService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listBanners() {
  ensureClient();
  const { data, error } = await supabase
    .from('banners')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load banners.'));
  return data || [];
}

export async function saveBanner(payload, id = null) {
  ensureClient();
  const row = {
    title: payload.title.trim(),
    subtitle: payload.subtitle?.trim() || null,
    description: payload.description?.trim() || null,
    image_url: payload.image_url || null,
    image_path: payload.image_path || null,
    link_url: payload.link_url?.trim() || null,
    placement: payload.placement || 'hero',
    display_order: Number(payload.display_order ?? 0),
    starts_at: payload.starts_at ? new Date(payload.starts_at).toISOString() : null,
    expires_at: payload.expires_at ? new Date(payload.expires_at).toISOString() : null,
    is_active: Boolean(payload.is_active),
  };

  if (id) {
    const { data, error } = await supabase.from('banners').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update banner.'));
    await logAdminActivity({ action: 'banner_updated', entityType: 'banner', entityId: data.id, entityLabel: data.title });
    return data;
  }

  const { data, error } = await supabase.from('banners').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create banner.'));
  await logAdminActivity({ action: 'banner_created', entityType: 'banner', entityId: data.id, entityLabel: data.title });
  return data;
}

export async function toggleBannerActive(id, isActive) {
  ensureClient();
  const { data, error } = await supabase
    .from('banners')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to toggle banner status.'));
  return data;
}

export async function deleteBanner(banner) {
  ensureClient();
  const { error } = await supabase.from('banners').delete().eq('id', banner.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete banner.'));
  if (banner.image_path) {
    await deleteImage(STORAGE_BUCKETS.BANNER_IMAGES, banner.image_path).catch(() => {});
  }
  await logAdminActivity({ action: 'banner_deleted', entityType: 'banner', entityId: banner.id, entityLabel: banner.title });
}
