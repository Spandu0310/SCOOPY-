import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export async function listTaxRules() {
  ensureClient();
  const { data, error } = await supabase.from('tax_rules').select('*').order('name', { ascending: true });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load tax rules.'));
  return data || [];
}

export async function saveTaxRule(payload, id = null) {
  ensureClient();
  const row = {
    name: payload.name.trim(),
    hsn_sac_code: payload.hsn_sac_code?.trim() || null,
    cgst_rate: Number(payload.cgst_rate || 0),
    sgst_rate: Number(payload.sgst_rate || 0),
    igst_rate: Number(payload.igst_rate || 0),
    is_tax_inclusive: Boolean(payload.is_tax_inclusive),
    effective_from: payload.effective_from || null,
    effective_to: payload.effective_to || null,
    is_default: Boolean(payload.is_default),
    is_active: Boolean(payload.is_active),
    notes: payload.notes?.trim() || null,
  };

  if (row.is_default) {
    await supabase.from('tax_rules').update({ is_default: false }).eq('is_default', true);
  }

  if (id) {
    const { data, error } = await supabase.from('tax_rules').update(row).eq('id', id).select().single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update tax rule.'));
    await logAdminActivity({ action: 'tax_rule_updated', entityType: 'tax_rule', entityId: data.id, entityLabel: data.name });
    return data;
  }

  const { data, error } = await supabase.from('tax_rules').insert(row).select().single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create tax rule.'));
  await logAdminActivity({ action: 'tax_rule_created', entityType: 'tax_rule', entityId: data.id, entityLabel: data.name });
  return data;
}

export async function deleteTaxRule(rule) {
  ensureClient();
  const { error } = await supabase.from('tax_rules').delete().eq('id', rule.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete tax rule.'));
  await logAdminActivity({ action: 'tax_rule_deleted', entityType: 'tax_rule', entityId: rule.id, entityLabel: rule.name });
}
