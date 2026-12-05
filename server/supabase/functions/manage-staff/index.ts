import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server environment is missing Supabase credentials.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Missing authorization token.' }, 401);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    const { data: callerProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, role, is_active')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (!callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
      return jsonResponse({ error: 'Forbidden: active administrator access required.' }, 403);
    }

    const actorName = callerProfile.full_name || callerProfile.email || 'Administrator';
    const body = await req.json();
    const { action } = body;

    if (action === 'invite') {
      const email = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.full_name || '').trim();
      const phone = body.phone ? String(body.phone).trim() : null;
      const assignedRole = String(body.assigned_role || 'order_staff');
      const permissions = Array.isArray(body.permissions) ? body.permissions : [];
      const revokedPermissions = Array.isArray(body.revoked_permissions) ? body.revoked_permissions : [];
      const isActive = body.is_active !== false;
      const notes = body.notes ? String(body.notes).trim() : null;
      const redirectTo = body.redirect_to ? String(body.redirect_to).trim() : undefined;

      if (!email || !fullName) {
        return jsonResponse({ error: 'Full name and email are required.' }, 400);
      }

      // Prevent duplicate staff accounts or conflicting existing profiles
      const { data: existingStaff } = await supabaseAdmin
        .from('staff_records')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existingStaff) {
        return jsonResponse({ error: 'A staff account with this email address already exists.' }, 409);
      }

      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('id, role')
        .eq('email', email)
        .maybeSingle();

      if (existingProfile) {
        return jsonResponse(
          { error: `Email "${email}" is already registered in Scoopy Bliss (${existingProfile.role}).` },
          409
        );
      }

      const { data: inviteData, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        email,
        {
          redirectTo,
          data: { full_name: fullName, role: assignedRole, brand: 'Scoopy Bliss' },
        }
      );

      if (inviteErr) {
        return jsonResponse({ error: inviteErr.message }, 400);
      }

      const authUserId = inviteData.user?.id ?? null;
      if (authUserId) {
        await supabaseAdmin.from('profiles').upsert({
          id: authUserId,
          full_name: fullName,
          email,
          phone,
          role: assignedRole,
          is_active: isActive,
        });

        if (!isActive) {
          await supabaseAdmin.auth.admin.updateUserById(authUserId, { ban_duration: '876000h' });
        }
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

      const { data: staffRow, error: staffErr } = await supabaseAdmin
        .from('staff_records')
        .insert({
          profile_id: authUserId,
          full_name: fullName,
          email,
          phone,
          assigned_role: assignedRole,
          permissions,
          revoked_permissions: revokedPermissions,
          is_active: isActive,
          notes,
          invited_at: now.toISOString(),
          invitation_status: 'invitation_sent',
          invitation_expires_at: expiresAt,
        })
        .select('*')
        .single();

      if (staffErr) {
        return jsonResponse({ error: staffErr.message }, 400);
      }

      await supabaseAdmin.from('activity_logs').insert({
        actor_id: callerProfile.id,
        actor_name: actorName,
        action: 'staff_created',
        entity_type: 'staff',
        entity_id: staffRow.id,
        entity_label: staffRow.full_name,
        details: { assigned_role: assignedRole, email, invitation_status: 'invitation_sent' },
      });

      return jsonResponse({ staff: staffRow, invited: true });
    }

    if (action === 'resend_invite') {
      const staffId = body.staff_id;
      const redirectTo = body.redirect_to ? String(body.redirect_to).trim() : undefined;

      const { data: staffRow, error: fetchErr } = await supabaseAdmin
        .from('staff_records')
        .select('*')
        .eq('id', staffId)
        .single();

      if (fetchErr || !staffRow) {
        return jsonResponse({ error: 'Staff record not found.' }, 404);
      }

      if (staffRow.invitation_status === 'activated') {
        return jsonResponse({ error: 'This staff account is already activated.' }, 400);
      }

      const { data: inviteData, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        staffRow.email,
        {
          redirectTo,
          data: { full_name: staffRow.full_name, role: staffRow.assigned_role, brand: 'Scoopy Bliss' },
        }
      );

      if (inviteErr) {
        await supabaseAdmin
          .from('staff_records')
          .update({ invitation_status: 'invitation_failed' })
          .eq('id', staffId);
        return jsonResponse({ error: inviteErr.message }, 400);
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

      const { data: updated, error: updErr } = await supabaseAdmin
        .from('staff_records')
        .update({
          profile_id: staffRow.profile_id || inviteData.user?.id || null,
          invited_at: now.toISOString(),
          invitation_status: 'invitation_sent',
          invitation_expires_at: expiresAt,
        })
        .eq('id', staffId)
        .select('*')
        .single();

      if (updErr) {
        return jsonResponse({ error: updErr.message }, 400);
      }

      await supabaseAdmin.from('activity_logs').insert({
        actor_id: callerProfile.id,
        actor_name: actorName,
        action: 'staff_invitation_resent',
        entity_type: 'staff',
        entity_id: staffId,
        entity_label: staffRow.full_name,
        details: { email: staffRow.email },
      });

      return jsonResponse({ staff: updated, invited: true });
    }

    if (action === 'toggle_active') {
      const staffId = body.staff_id;
      const isActive = Boolean(body.is_active);
      const { data: staffRow, error: fetchErr } = await supabaseAdmin
        .from('staff_records')
        .select('*')
        .eq('id', staffId)
        .single();

      if (fetchErr || !staffRow) {
        return jsonResponse({ error: 'Staff record not found.' }, 404);
      }

      await supabaseAdmin.from('staff_records').update({ is_active: isActive }).eq('id', staffId);

      if (staffRow.profile_id) {
        await supabaseAdmin.from('profiles').update({ is_active: isActive }).eq('id', staffRow.profile_id);
        await supabaseAdmin.auth.admin.updateUserById(staffRow.profile_id, {
          ban_duration: isActive ? 'none' : '876000h',
        });
      }

      await supabaseAdmin.from('activity_logs').insert({
        actor_id: callerProfile.id,
        actor_name: actorName,
        action: isActive ? 'staff_activated' : 'staff_deactivated',
        entity_type: 'staff',
        entity_id: staffId,
        entity_label: staffRow.full_name,
      });

      return jsonResponse({ success: true, is_active: isActive });
    }

    if (action === 'delete') {
      const staffId = body.staff_id;
      const { data: staffRow, error: fetchErr } = await supabaseAdmin
        .from('staff_records')
        .select('*')
        .eq('id', staffId)
        .single();

      if (fetchErr || !staffRow) {
        return jsonResponse({ error: 'Staff record not found.' }, 404);
      }

      if (staffRow.profile_id === callerProfile.id) {
        return jsonResponse({ error: 'You cannot delete your own administrator account.' }, 400);
      }

      if (staffRow.profile_id) {
        await supabaseAdmin.from('profiles').update({ is_active: false }).eq('id', staffRow.profile_id);
        await supabaseAdmin.auth.admin.updateUserById(staffRow.profile_id, { ban_duration: '876000h' });
      }

      const { count: orderRefs } = await supabaseAdmin
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('assigned_delivery_staff_id', staffId);

      if ((orderRefs ?? 0) > 0) {
        await supabaseAdmin.from('staff_records').update({ is_active: false }).eq('id', staffId);
        await supabaseAdmin.from('activity_logs').insert({
          actor_id: callerProfile.id,
          actor_name: actorName,
          action: 'staff_access_revoked',
          entity_type: 'staff',
          entity_id: staffId,
          entity_label: staffRow.full_name,
          details: { reason: 'Preserved due to historical delivery order references' },
        });
        return jsonResponse({ revokedOnly: true, message: 'Access revoked; record preserved for order history.' });
      }

      await supabaseAdmin.from('staff_records').delete().eq('id', staffId);
      if (staffRow.profile_id) {
        await supabaseAdmin.auth.admin.deleteUser(staffRow.profile_id);
      }

      await supabaseAdmin.from('activity_logs').insert({
        actor_id: callerProfile.id,
        actor_name: actorName,
        action: 'staff_deleted',
        entity_type: 'staff',
        entity_id: staffId,
        entity_label: staffRow.full_name,
      });

      return jsonResponse({ deleted: true });
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
