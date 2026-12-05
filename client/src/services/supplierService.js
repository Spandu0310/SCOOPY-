import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listSuppliers() {
  ensureClient();
  const { data, error } = await supabase.from('suppliers').select('*').order('name', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load suppliers.'));
  return data || [];
}

export async function saveSupplier(payload, id = null) {
  ensureClient();
  const row = {
    name: payload.name.trim(),
    contact_person: payload.contact_person?.trim() || null,
    phone: payload.phone?.trim() || null,
    email: payload.email?.trim() || null,
    address: payload.address?.trim() || null,
    supply_category: payload.supply_category || 'ingredients',
    status: payload.status || 'active',
    notes: payload.notes?.trim() || null,
  };

  if (id) {
    const { data, error } = await supabase.from('suppliers').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update supplier.'));
    await logAdminActivity({ action: 'supplier_updated', entityType: 'supplier', entityId: data.id, entityLabel: data.name });
    return data;
  }

  const { data, error } = await supabase.from('suppliers').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create supplier.'));
  await logAdminActivity({ action: 'supplier_created', entityType: 'supplier', entityId: data.id, entityLabel: data.name });
  return data;
}

export async function deleteSupplier(supplier) {
  ensureClient();
  const { count, error: refErr } = await supabase
    .from('supplier_purchases')
    .select('id', { count: 'exact', head: true })
    .eq('supplier_id', supplier.id);
  if (refErr) throw new Error(sanitizeErrorMessage(refErr, 'Failed to verify supplier purchase records.'));
  if ((count ?? 0) > 0) {
    throw new Error(`Cannot delete "${supplier.name}" because ${count} purchase record(s) exist. Set status to inactive instead.`);
  }

  const { error } = await supabase.from('suppliers').delete().eq('id', supplier.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete supplier.'));
  await logAdminActivity({ action: 'supplier_deleted', entityType: 'supplier', entityId: supplier.id, entityLabel: supplier.name });
}

export async function listSupplierPurchases(supplierId = '') {
  ensureClient();
  let query = supabase
    .from('supplier_purchases')
    .select('*, suppliers:supplier_id(name)')
    .order('purchased_at', { ascending: false })
    .limit(50);

  if (supplierId) query = query.eq('supplier_id', supplierId);
  const { data, error } = await query;
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load purchase records.'));
  return data || [];
}

export async function addSupplierPurchase(payload) {
  ensureClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const row = {
    supplier_id: payload.supplier_id,
    reference_number: payload.reference_number?.trim() || null,
    item_summary: payload.item_summary.trim(),
    total_amount: Number(payload.total_amount || 0),
    purchased_at: payload.purchased_at ? new Date(payload.purchased_at).toISOString() : new Date().toISOString(),
    notes: payload.notes?.trim() || null,
    created_by: user?.id || null,
  };

  const { data, error } = await supabase.from('supplier_purchases').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to record purchase.'));
  await logAdminActivity({
    action: 'supplier_purchase_recorded',
    entityType: 'supplier_purchase',
    entityId: data.id,
    entityLabel: data.reference_number || data.item_summary,
  });
  return data;
}
