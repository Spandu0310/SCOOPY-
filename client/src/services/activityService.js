import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function logAdminActivity({ action, entityType, entityId = null, entityLabel = null, details = {} }) {
  if (!supabase) return;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    let actorName = user?.email || 'Administrator';
    if (user?.id) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', user.id)
        .maybeSingle();
      if (prof) actorName = prof.full_name?.trim() || prof.email || actorName;
    }

    await supabase.from('activity_logs').insert({
      actor_id: user?.id || null,
      actor_name: actorName,
      action,
      entity_type: entityType,
      entity_id: entityId,
      entity_label: entityLabel,
      details,
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function listActivityLogs({ entityType = '', page = 1, pageSize = 15 } = {}) {
  ensureClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('activity_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (entityType) query = query.eq('entity_type', entityType);

  const { data, count, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load activity logs.'));
  return { items: data || [], total: count ?? 0 };
}

export async function listNotifications({ unreadOnly = false, limit = 20 } = {}) {
  ensureClient();
  let query = supabase
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (unreadOnly) query = query.eq('is_read', false);

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load notifications.'));
  return data || [];
}

export async function markNotificationRead(id) {
  ensureClient();
  const { error } = await supabase.from('admin_notifications').update({ is_read: true }).eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update notification.'));
}

export async function markAllNotificationsRead() {
  ensureClient();
  const { error } = await supabase.from('admin_notifications').update({ is_read: true }).eq('is_read', false);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to mark notifications read.'));
}
