import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const rzpKeyId = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
    const rzpKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !rzpKeyId || !rzpKeySecret) {
      return jsonResponse({ error: 'Razorpay server credentials not configured.' }, 500, cors);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Authentication required.' }, 401, cors);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Invalid session.' }, 401, cors);
    }

    const { data: caller } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, role, is_active')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (!caller || caller.role !== 'admin' || !caller.is_active) {
      return jsonResponse({ error: 'Forbidden: administrator access required.' }, 403, cors);
    }

    const { payment_id, amount_inr, reason } = await req.json();
    const { data: paymentRow, error: payErr } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('id', payment_id)
      .single();

    if (payErr || !paymentRow || !paymentRow.razorpay_payment_id) {
      return jsonResponse({ error: 'Razorpay payment record not found.' }, 404, cors);
    }

    const refundAmountInr = amount_inr != null ? Number(amount_inr) : Number(paymentRow.amount);
    if (Number.isNaN(refundAmountInr) || refundAmountInr <= 0 || refundAmountInr > Number(paymentRow.amount)) {
      return jsonResponse({ error: 'Invalid refund amount.' }, 400, cors);
    }

    const authBasic = btoa(`${rzpKeyId}:${rzpKeySecret}`);
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${paymentRow.razorpay_payment_id}/refund`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authBasic}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(refundAmountInr * 100),
        notes: { reason: reason || 'Admin initiated refund', order_id: paymentRow.order_id },
      }),
    });

    const rzpRefund = await rzpRes.json();
    if (!rzpRes.ok || !rzpRefund?.id) {
      return jsonResponse({ error: rzpRefund?.error?.description || 'Razorpay refund failed.' }, 502, cors);
    }

    const isFull = refundAmountInr >= Number(paymentRow.amount);
    await supabaseAdmin
      .from('payments')
      .update({
        refund_status: rzpRefund.status || 'pending',
        refund_amount: refundAmountInr,
        status: rzpRefund.status === 'processed' ? (isFull ? 'refunded' : 'partially_refunded') : 'refund_pending',
      })
      .eq('id', paymentRow.id);

    if (isFull && rzpRefund.status === 'processed') {
      await supabaseAdmin
        .from('orders')
        .update({ payment_status: 'refunded', status: 'Refunded' })
        .eq('id', paymentRow.order_id);
    }

    await supabaseAdmin.from('activity_logs').insert({
      actor_id: caller.id,
      actor_name: caller.full_name || caller.email,
      action: 'razorpay_refund_initiated',
      entity_type: 'payment',
      entity_id: paymentRow.id,
      details: { refund_id: rzpRefund.id, amount: refundAmountInr, reason },
    });

    return jsonResponse({ refund: rzpRefund, status: rzpRefund.status }, 200, cors);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Refund error.' }, 500, cors);
  }
});
