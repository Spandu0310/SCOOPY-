import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listStaffOrders({ status = '', search = '', deliveryStaffId = null } = {}) {
  ensureClient();
  let query = supabase
    .from('orders')
    .select('*, order_items(*), assigned_staff:staff_records!orders_assigned_delivery_staff_id_fkey(id, full_name, staff_code)')
    .order('placed_at', { ascending: false })
    .limit(100);

  if (status) query = query.eq('status', status);
  if (deliveryStaffId) query = query.eq('assigned_delivery_staff_id', deliveryStaffId);
  if (search.trim()) {
    const q = search.trim();
    query = query.or(`order_number.ilike.%${q}%,customer_name_snapshot.ilike.%${q}%,customer_phone_snapshot.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load orders.'));
  return data || [];
}

export async function listDeliveryStaffMembers() {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_records')
    .select('id, staff_code, full_name, phone, assigned_role')
    .eq('assigned_role', 'delivery_staff')
    .eq('is_active', true)
    .order('full_name');

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load delivery staff.'));
  return data || [];
}

export async function listAllActiveStaffMembers() {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_records')
    .select('id, staff_code, full_name, assigned_role')
    .eq('is_active', true)
    .order('full_name');

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load staff list.'));
  return data || [];
}

export async function assignDeliveryStaff(orderId, staffId) {
  ensureClient();
  const { data, error } = await supabase.rpc('assign_delivery_staff', {
    p_order_id: orderId,
    p_staff_id: staffId,
  });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to assign delivery staff.'));
  return data;
}

export async function recordDeliveryAttempt(orderId, reason) {
  ensureClient();
  const { data, error } = await supabase.rpc('record_delivery_attempt', {
    p_order_id: orderId,
    p_reason: reason,
  });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to record delivery issue.'));
  return data;
}

export async function listOrderSupportNotes(orderId) {
  ensureClient();
  const { data, error } = await supabase
    .from('order_support_notes')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load support notes.'));
  return data || [];
}

export async function addOrderSupportNote({ orderId, issueCategory, note, escalatedToManager, authorId, authorName }) {
  ensureClient();
  const { data, error } = await supabase
    .from('order_support_notes')
    .insert({
      order_id: orderId,
      author_id: authorId || null,
      author_name: authorName || 'Staff',
      issue_category: issueCategory || 'general',
      note: note.trim(),
      escalated_to_manager: Boolean(escalatedToManager),
    })
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to save support note.'));

  await logAdminActivity({
    action: 'support_note_added',
    entityType: 'order',
    entityId: orderId,
    details: { issue_category: issueCategory, escalated_to_manager: Boolean(escalatedToManager) },
  });

  return data;
}

export async function listStaffTasks({ assignedTo = null } = {}) {
  ensureClient();
  let query = supabase
    .from('staff_tasks')
    .select('*, assignee:staff_records!staff_tasks_assigned_to_fkey(id, full_name, staff_code, assigned_role), related_order:orders(id, order_number)')
    .order('created_at', { ascending: false });

  if (assignedTo) query = query.eq('assigned_to', assignedTo);

  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load tasks.'));
  return data || [];
}

export async function createStaffTask({ title, description, assignedTo, relatedOrderId, priority, dueAt, assignedBy }) {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_tasks')
    .insert({
      title: title.trim(),
      description: description?.trim() || null,
      assigned_to: assignedTo || null,
      assigned_by: assignedBy || null,
      related_order_id: relatedOrderId || null,
      priority: priority || 'normal',
      due_at: dueAt || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create task.'));

  if (assignedTo) {
    await supabase.from('staff_notifications').insert({
      recipient_staff_id: assignedTo,
      type: 'task',
      title: `New Task: ${title.trim()}`,
      message: description?.trim() || 'A new operational task was assigned to you.',
      related_order_id: relatedOrderId || null,
    });
  }

  await logAdminActivity({
    action: 'task_created',
    entityType: 'task',
    entityId: data.id,
    entityLabel: data.title,
  });

  return data;
}

export async function updateStaffTaskStatus(taskId, status) {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_tasks')
    .update({
      status,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update task status.'));

  await logAdminActivity({
    action: `task_${status}`,
    entityType: 'task',
    entityId: data.id,
    entityLabel: data.title,
  });

  return data;
}

export async function listStaffNotifications({ limit = 20 } = {}) {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return [];
  return data || [];
}

export async function markStaffNotificationRead(id) {
  ensureClient();
  await supabase.from('staff_notifications').update({ is_read: true }).eq('id', id);
}

export async function updateMyStaffProfile(staffId, profileId, { full_name, phone }) {
  ensureClient();
  const cleanName = full_name.trim();
  const cleanPhone = phone?.trim() || null;

  if (staffId) {
    const { error } = await supabase
      .from('staff_records')
      .update({ full_name: cleanName, phone: cleanPhone })
      .eq('id', staffId);
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update staff profile.'));
  }

  if (profileId) {
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: cleanName, phone: cleanPhone })
      .eq('id', profileId);
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update user profile.'));
  }
}
