import { createEphemeralAuthClient, supabase } from '../lib/supabase';
import {
  ALL_PERMISSION_KEYS,
  DEFAULT_ROLE_PERMISSIONS,
  STAFF_ROLE_OPTIONS,
} from '../utils/rbac';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export { STAFF_ROLE_OPTIONS };
export const STAFF_PERMISSION_OPTIONS = ALL_PERMISSION_KEYS;

export async function listStaffRecords() {
  ensureClient();
  const { data, error } = await supabase
    .from('staff_records')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load staff records.'));
  return data || [];
}

export async function listRolePermissions() {
  ensureClient();
  const { data, error } = await supabase
    .from('role_permissions')
    .select('*')
    .order('role_name', { ascending: true });

  if (error) {
    // Graceful fallback if Phase 3 SQL is not yet executed
    return Object.entries(DEFAULT_ROLE_PERMISSIONS).map(([role_name, permissions]) => ({
      role_name,
      display_name: role_name.replace(/_/g, ' '),
      description: '',
      permissions,
    }));
  }
  return data || [];
}

export async function updateRolePermissions(roleName, permissions) {
  ensureClient();
  const { data, error } = await supabase
    .from('role_permissions')
    .upsert(
      {
        role_name: roleName,
        display_name: STAFF_ROLE_OPTIONS.find((r) => r.value === roleName)?.label || roleName,
        permissions,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'role_name' }
    )
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update role permissions.'));

  await logAdminActivity({
    action: 'role_permissions_updated',
    entityType: 'role',
    entityLabel: roleName,
    details: { permissions_count: permissions.length },
  });

  return data;
}

export async function saveStaffRecord(payload, id = null) {
  ensureClient();
  const row = {
    full_name: payload.full_name.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone?.trim() || null,
    assigned_role: payload.assigned_role,
    permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
    revoked_permissions: Array.isArray(payload.revoked_permissions) ? payload.revoked_permissions : [],
    is_active: Boolean(payload.is_active),
    notes: payload.notes?.trim() || null,
  };

  if (id) {
    const { data, error } = await supabase
      .from('staff_records')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update staff record.'));

    if (data.profile_id) {
      await supabase
        .from('profiles')
        .update({
          full_name: row.full_name,
          phone: row.phone,
          role: row.assigned_role,
          is_active: row.is_active,
        })
        .eq('id', data.profile_id);
    }

    await logAdminActivity({
      action: 'staff_updated',
      entityType: 'staff',
      entityId: data.id,
      entityLabel: data.full_name,
      details: {
        assigned_role: row.assigned_role,
        added_permissions: row.permissions,
        revoked_permissions: row.revoked_permissions,
      },
    });
    return { staff: data, invited: false };
  }

  // Creating new staff: check duplicate email first
  const { data: existing } = await supabase
    .from('staff_records')
    .select('id, profile_id')
    .eq('email', row.email)
    .maybeSingle();

  if (existing && existing.profile_id) {
    throw new Error(`A staff account for "${row.email}" already exists.`);
  }

  // Provision directly via Supabase Auth signUp on a non-persisting client (never stores password in DB, never logs out Admin)
  if (payload.password) {
    const ephemeral = createEphemeralAuthClient();
    if (!ephemeral) throw new Error('Supabase is not configured.');

    const { data: signUpData, error: signUpErr } = await ephemeral.auth.signUp({
      email: row.email,
      password: payload.password,
      options: {
        data: { full_name: row.full_name, role: row.assigned_role },
      },
    });

    if (signUpErr) {
      throw new Error(sanitizeErrorMessage(signUpErr, 'Unable to create staff auth account.'));
    }

    const userId = signUpData.user?.id;
    if (!userId) {
      throw new Error('Supabase Auth did not return a user ID for this staff account.');
    }

    const { data: provisioned, error: rpcErr } = await supabase.rpc('admin_provision_staff_record', {
      p_user_id: userId,
      p_full_name: row.full_name,
      p_email: row.email,
      p_phone: row.phone,
      p_assigned_role: row.assigned_role,
      p_permissions: row.permissions,
      p_revoked_permissions: row.revoked_permissions,
      p_is_active: row.is_active,
      p_notes: row.notes,
    });

    if (rpcErr) {
      throw new Error(sanitizeErrorMessage(rpcErr, 'Auth user created, but failed to link staff profile. Ensure database_setup.sql is executed.'));
    }

    return {
      staff: provisioned,
      createdWithPassword: true,
      needsEmailConfirm: !signUpData.session,
    };
  }

  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/staff/setup-password` : undefined;

  if (payload.sendInvite !== false) {
    try {
      const { data: fnData, error: fnErr } = await supabase.functions.invoke('manage-staff', {
        body: { action: 'invite', redirect_to: redirectTo, ...row },
      });
      if (fnErr) {
        throw new Error(fnErr.message || 'Invitation service failed.');
      }
      if (fnData?.error) {
        throw new Error(fnData.error);
      }
      if (fnData?.staff) {
        return { staff: fnData.staff, invited: true };
      }
    } catch (invokeErr) {
      // If it was a conflict/validation error from the Edge Function, rethrow directly
      if (invokeErr?.message && !invokeErr.message.includes('Failed to send a request to the Edge Function')) {
        throw invokeErr;
      }
    }
  }

  const { data, error } = await supabase
    .from('staff_records')
    .insert({ ...row, invitation_status: 'pending_activation' })
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to create staff record.'));

  await logAdminActivity({
    action: 'staff_created',
    entityType: 'staff',
    entityId: data.id,
    entityLabel: data.full_name,
    details: { assigned_role: row.assigned_role, invitation_status: 'pending_activation' },
  });

  return {
    staff: data,
    invited: false,
    warning:
      'Staff record saved as Pending Activation. Deploy the manage-staff Edge Function to send Supabase Auth email invitations.',
  };
}

export async function resendStaffInvitation(staff) {
  ensureClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/staff/setup-password` : undefined;

  const { data, error } = await supabase.functions.invoke('manage-staff', {
    body: { action: 'resend_invite', staff_id: staff.id, redirect_to: redirectTo },
  });

  if (error) {
    throw new Error(error.message || 'Unable to resend invitation. Ensure manage-staff Edge Function is deployed.');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data;
}

export async function toggleStaffActive(staff, isActive) {
  ensureClient();
  try {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke('manage-staff', {
      body: { action: 'toggle_active', staff_id: staff.id, is_active: isActive },
    });
    if (!fnErr && fnData?.success) {
      return { ...staff, is_active: isActive };
    }
  } catch {
    // Fallback to DB update
  }

  const { data, error } = await supabase
    .from('staff_records')
    .update({ is_active: isActive })
    .eq('id', staff.id)
    .select()
    .single();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update staff status.'));

  if (staff.profile_id) {
    await supabase.from('profiles').update({ is_active: isActive }).eq('id', staff.profile_id);
  }

  await logAdminActivity({
    action: isActive ? 'staff_activated' : 'staff_deactivated',
    entityType: 'staff',
    entityId: staff.id,
    entityLabel: staff.full_name,
  });
  return data;
}

export async function deleteStaffRecord(staff) {
  ensureClient();
  try {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke('manage-staff', {
      body: { action: 'delete', staff_id: staff.id },
    });
    if (!fnErr && (fnData?.deleted || fnData?.revokedOnly)) {
      return fnData;
    }
  } catch {
    // Fallback to DB delete
  }

  const { error } = await supabase.from('staff_records').delete().eq('id', staff.id);
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete staff record.'));
  await logAdminActivity({
    action: 'staff_deleted',
    entityType: 'staff',
    entityId: staff.id,
    entityLabel: staff.full_name,
  });
  return { deleted: true };
}

export async function listStaffActivityLogs(limit = 50) {
  ensureClient();
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .in('entity_type', ['staff', 'role', 'order', 'product', 'task'])
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load staff activity logs.'));
  return data || [];
}
