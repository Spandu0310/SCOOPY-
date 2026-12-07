import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getCorsHeaders, hmacSha256Hex, jsonResponse, timingSafeEqualHex } from '../_shared/cors.ts';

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
      return jsonResponse({ error: 'Server payment verification credentials missing.' }, 500, cors);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Authentication required.' }, 401, cors);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData?.user) {
      return jsonResponse({ error: 'Invalid session.' }, 401, cors);
    }

    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: 'Missing Razorpay verification parameters.' }, 400, cors);
    }

    // 1. Verify customer owns the internal order & Razorpay order ID matches
    const { data: customer } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('profile_id', authData.user.id)
      .maybeSingle();

    const { data: order, error: ordErr } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .single();

    if (ordErr || !order || order.customer_id !== customer?.id) {
      return jsonResponse({ error: 'Order not found or unauthorized.' }, 403, cors);
    }

    if (order.razorpay_order_id !== razorpay_order_id) {
      return jsonResponse({ error: 'Razorpay Order ID mismatch.' }, 400, cors);
    }

    // 2. Verify HMAC-SHA256 signature using RAZORPAY_KEY_SECRET
    const expectedSig = await hmacSha256Hex(rzpKeySecret, `${razorpay_order_id}|${razorpay_payment_id}`);
    if (!timingSafeEqualHex(expectedSig, String(razorpay_signature))) {
      await supabaseAdmin
        .from('payments')
        .update({ status: 'failed', failure_reason: 'Invalid payment signature' })
        .eq('order_id', order.id);
      return jsonResponse({ error: 'Invalid Razorpay payment signature.' }, 400, cors);
    }

    // 3. Fetch authoritative payment details from Razorpay API
    const authBasic = btoa(`${rzpKeyId}:${rzpKeySecret}`);
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
      headers: { Authorization: `Basic ${authBasic}` },
    });
    const rzpPay = await rzpRes.json();

    if (!rzpRes.ok || !rzpPay?.id) {
      return jsonResponse({ error: 'Unable to verify payment with Razorpay.' }, 502, cors);
    }

    const expectedPaise = Math.round(Number(order.total_amount) * 100);
    if (
      rzpPay.order_id !== razorpay_order_id ||
      Number(rzpPay.amount) !== expectedPaise ||
      rzpPay.currency !== 'INR'
    ) {
      return jsonResponse({ error: 'Payment amount, currency, or order mismatch.' }, 400, cors);
    }

    if (rzpPay.status === 'authorized') {
      await supabaseAdmin
        .from('payments')
        .update({
          razorpay_payment_id,
          razorpay_signature,
          payment_method: rzpPay.method || 'razorpay',
          status: 'authorized',
          metadata: rzpPay,
        })
        .eq('order_id', order.id);

      return jsonResponse(
        { verified: false, status: 'authorized', message: 'Payment authorized and awaiting capture.' },
        200,
        cors
      );
    }

    if (rzpPay.status !== 'captured') {
      await supabaseAdmin
        .from('payments')
        .update({
          razorpay_payment_id,
          status: 'failed',
          failure_reason: rzpPay.error_description || `Unexpected status: ${rzpPay.status}`,
          metadata: rzpPay,
        })
        .eq('order_id', order.id);

      return jsonResponse({ error: `Payment not captured (status: ${rzpPay.status}).` }, 400, cors);
    }

    // 4. Atomically confirm order, deduct inventory once, and generate invoice
    const { data: confirmed, error: confErr } = await supabaseAdmin.rpc('confirm_paid_order', {
      p_order_id: order.id,
      p_razorpay_order_id: razorpay_order_id,
      p_razorpay_payment_id: razorpay_payment_id,
      p_payment_method: rzpPay.method || 'razorpay',
      p_amount: Number(order.total_amount),
      p_raw_payload: { method: rzpPay.method, email: rzpPay.email, contact: rzpPay.contact },
    });

    if (confErr) {
      return jsonResponse({ error: confErr.message }, 500, cors);
    }

    return jsonResponse(
      {
        verified: true,
        status: 'paid',
        order: confirmed.order,
        invoice: confirmed.invoice,
      },
      200,
      cors
    );
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Verification error.' }, 500, cors);
  }
});
