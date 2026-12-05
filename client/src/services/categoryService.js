import { STORAGE_BUCKETS, supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';
import { deleteImage } from './storageService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listCategories() {
  ensureClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load categories.'));
  return data || [];
}

export async function listActiveMainCategories() {
  ensureClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .is('parent_id', null)
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load main categories.'));
  return data || [];
}

export async function listActiveSubcategories(parentId) {
  ensureClient();
  if (!parentId) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('parent_id', parentId)
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load subcategories.'));
  return data || [];
}

export async function saveCategory(payload, id = null) {
  ensureClient();
  const row = {
    parent_id: payload.parent_id || null,
    name: payload.name.trim(),
    slug: payload.slug.trim().toLowerCase(),
    description: payload.description?.trim() || null,
    image_url: payload.image_url || null,
    image_path: payload.image_path || null,
    display_order: Number(payload.display_order ?? 0),
    is_active: Boolean(payload.is_active),
    is_seed_data: false,
  };

  if (id && row.parent_id === id) {
    throw new Error('A category cannot be its own parent.');
  }

  if (id) {
    const { data, error } = await supabase.from('categories').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update category.'));
    await logAdminActivity({ action: 'category_updated', entityType: 'category', entityId: data.id, entityLabel: data.name });
    return data;
  }

  const { data, error } = await supabase.from('categories').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create category.'));
  await logAdminActivity({ action: 'category_created', entityType: 'category', entityId: data.id, entityLabel: data.name });
  return data;
}

export async function toggleCategoryActive(id, isActive) {
  ensureClient();
  const { data, error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update category status.'));
  await logAdminActivity({
    action: isActive ? 'category_activated' : 'category_deactivated',
    entityType: 'category',
    entityId: id,
    entityLabel: data.name,
  });
  return data;
}

export async function deleteCategory(category) {
  ensureClient();
  const { count, error: countErr } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .or(`category_id.eq.${category.id},subcategory_id.eq.${category.id}`);

  if (countErr) throw new Error(sanitizeErrorMessage(countErr, 'Failed to verify category usage.'));
  if ((count ?? 0) > 0) {
    throw new Error(`Cannot delete "${category.name}" because ${count} product(s) reference it. Reassign or delete those products first.`);
  }

  const { count: childCount, error: childErr } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('parent_id', category.id);
  if (childErr) throw new Error(sanitizeErrorMessage(childErr, 'Failed to verify subcategories.'));
  if ((childCount ?? 0) > 0) {
    throw new Error(`Cannot delete "${category.name}" because it has ${childCount} subcategory(ies).`);
  }

  const { error } = await supabase.from('categories').delete().eq('id', category.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete category.'));

  if (category.image_path) {
    await deleteImage(STORAGE_BUCKETS.CATEGORY_IMAGES, category.image_path).catch(() => {});
  }
  await logAdminActivity({ action: 'category_deleted', entityType: 'category', entityId: category.id, entityLabel: category.name });
}
