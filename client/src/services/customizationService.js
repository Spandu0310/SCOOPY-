import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listCustomizationGroups() {
  ensureClient();
  const { data, error } = await supabase
    .from('customization_groups')
    .select(
      `
      *,
      customization_options (*)
    `
    )
    .order('name', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load customization groups.'));
  return (data || []).map((g) => ({
    ...g,
    customization_options: (g.customization_options || []).sort(
      (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name)
    ),
  }));
}

export async function saveCustomizationGroup(payload, id = null) {
  ensureClient();
  const row = {
    name: payload.name.trim(),
    description: payload.description?.trim() || null,
    selection_type: payload.selection_type,
    is_required: Boolean(payload.is_required),
    min_selections: Number(payload.min_selections ?? 0),
    max_selections: Number(payload.max_selections ?? 1),
    is_active: Boolean(payload.is_active),
    is_seed_data: false,
  };

  if (id) {
    const { data, error } = await supabase
      .from('customization_groups')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update customization group.'));
    return data;
  }

  const { data, error } = await supabase.from('customization_groups').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create customization group.'));
  return data;
}

export async function deleteCustomizationGroup(id) {
  ensureClient();
  const { error } = await supabase.from('customization_groups').delete().eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete customization group.'));
}

export async function saveCustomizationOption(payload, id = null) {
  ensureClient();
  const row = {
    group_id: payload.group_id,
    name: payload.name.trim(),
    additional_charge: Number(payload.additional_charge ?? 0),
    display_order: Number(payload.display_order ?? 0),
    is_active: Boolean(payload.is_active),
    is_seed_data: false,
  };

  if (id) {
    const { data, error } = await supabase
      .from('customization_options')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update customization option.'));
    return data;
  }

  const { data, error } = await supabase.from('customization_options').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create customization option.'));
  return data;
}

export async function deleteCustomizationOption(id) {
  ensureClient();
  const { error } = await supabase.from('customization_options').delete().eq('id', id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete customization option.'));
}

export async function getProductAssignedGroupIds(productId) {
  ensureClient();
  const { data, error } = await supabase
    .from('product_customization_groups')
    .select('group_id, display_order')
    .eq('product_id', productId)
    .order('display_order', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load assigned customization groups.'));
  return (data || []).map((row) => row.group_id);
}

export async function syncProductCustomizationGroups(productId, groupIds = []) {
  ensureClient();
  const { error: delErr } = await supabase
    .from('product_customization_groups')
    .delete()
    .eq('product_id', productId);
  if (delErr) throw new Error(sanitizeErrorMessage(delErr, 'Failed to update product customization links.'));

  if (groupIds.length === 0) return;

  const rows = groupIds.map((groupId, index) => ({
    product_id: productId,
    group_id: groupId,
    display_order: index,
  }));

  const { error: insErr } = await supabase.from('product_customization_groups').insert(rows);
  if (insErr) throw new Error(sanitizeErrorMessage(insErr, 'Failed to assign customization groups.'));
}
