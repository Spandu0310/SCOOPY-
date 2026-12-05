import { supabase } from '../lib/supabase';
import { sanitizeErrorMessage } from '../utils/validators';
import { logAdminActivity } from './activityService';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check client/.env.');
}

export async function getAdminProfile(userId) {
  ensureClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, role, is_active')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load profile.'));
  return data;
}

export async function updateMyAdminProfile(userId, payload) {
  ensureClient();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: payload.full_name?.trim() || '',
      phone: payload.phone?.trim() || null,
    })
    .eq('id', userId)
    .select('id, full_name, email, phone, role, is_active')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update admin profile.'));
  await logAdminActivity({
    action: 'admin_profile_updated',
    entityType: 'profile',
    entityId: userId,
    entityLabel: data.full_name || data.email,
  });
  return data;
}

export async function signInAdmin(email, password) {
  ensureClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Unable to sign in.'));
  }

  const profile = await getAdminProfile(data.user.id);
  if (!profile || profile.role !== 'admin' || !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error('Access denied. This account does not have active administrator privileges.');
  }

  return { user: data.user, session: data.session, profile };
}

export async function signOutAdmin() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to sign out.'));
}

export async function signUpCustomer({ fullName, email, phone, password }) {
  ensureClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
    },
  });

  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Unable to create your account.'));
  }

  if (data.session && data.user) {
    if (phone?.trim()) {
      await supabase
        .from('profiles')
        .update({ phone: phone.trim(), full_name: fullName.trim() })
        .eq('id', data.user.id);
    }
    try {
      await supabase.rpc('ensure_my_customer_record');
    } catch {
      // Non-fatal if RPC is not yet deployed
    }
  }

  const profile = data.user ? await getAdminProfile(data.user.id).catch(() => null) : null;
  return { user: data.user, session: data.session, profile };
}

export async function signInCustomer(email, password) {
  ensureClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Invalid email or password.'));
  }

  const profile = await getAdminProfile(data.user.id);
  if (profile && !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error('This account has been deactivated. Please contact store support.');
  }

  try {
    await supabase.rpc('ensure_my_customer_record');
  } catch {
    // Non-fatal if RPC is not yet deployed
  }

  return { user: data.user, session: data.session, profile };
}

export async function requestPasswordReset(email) {
  ensureClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to send password reset email.'));
}

export async function updateCustomerPassword(newPassword) {
  ensureClient();
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to update password.'));
  return data;
}

export async function getMyStaffContext() {
  ensureClient();
  const { data, error } = await supabase.rpc('get_my_staff_context');
  if (error) return null;
  return data;
}

export async function signInStaff(email, password) {
  ensureClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(sanitizeErrorMessage(error, 'Unable to sign in.'));
  }

  const profile = await getAdminProfile(data.user.id);
  const allowedRoles = ['admin', 'manager', 'order_staff', 'kitchen_staff', 'delivery_staff'];
  if (!profile || !allowedRoles.includes(profile.role) || !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error('Access denied. This account does not have active staff or administrator access.');
  }

  const staffContext = await getMyStaffContext();
  if (profile.role !== 'admin' && (!staffContext || !staffContext.is_active)) {
    await supabase.auth.signOut();
    throw new Error('Access denied. Your staff account is inactive or not provisioned.');
  }

  return { user: data.user, session: data.session, profile, staffContext };
}
