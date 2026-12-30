import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { cleanEnv, getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  try {
    const supabaseUrl = cleanEnv('SUPABASE_URL');
    const serviceRoleKey = cleanEnv('SUPABASE_SERVICE_ROLE_KEY');
    const rzpKeyId = cleanEnv('RAZORPAY_KEY_ID');
    const rzpKeySecret = cleanEnv('RAZORPAY_KEY_SECRET');

    if (!supabaseUrl || !serviceRoleKey || !rzpKeyId || !rzpKeySecret) {
      return jsonResponse({ error: 'Razorpay or Supabase server credentials are not configured.' }, 500, cors);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Please sign in to pay online via Razorpay.' }, 401, cors);
    }

    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? serviceRoleKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData?.user) {
      return jsonResponse({ error: 'Invalid or expired customer session.' }, 401, cors);
    }

    const body = await req.json();
    let orderId = body.order_id as string | undefined;
    let orderNumber = '';
    let totalAmount = 0;

    if (orderId) {
      // Retry payment on an existing unpaid order owned by this customer
      const { data: customer } = await supabaseAdmin
        .from('customers')
        .select('id')
        .eq('profile_id', authData.user.id)
        .maybeSingle();

      const { data: existingOrder, error: ordErr } = await supabaseAdmin
        .from('orders')
        .select('id, order_number, customer_id, total_amount, payment_status, status, razorpay_order_id')
        .eq('id', orderId)
        .single();

      if (ordErr || !existingOrder || existingOrder.customer_id !== customer?.id) {
        return jsonResponse({ error: 'Order not found for this customer.' }, 404, cors);
      }
      if (existingOrder.payment_status === 'paid') {
        return jsonResponse({ error: 'This order has already been paid.' }, 400, cors);
      }
      if (['Cancelled', 'Refunded'].includes(existingOrder.status)) {
        return jsonResponse({ error: 'Cannot pay for a cancelled or refunded order.' }, 400, cors);
      }

      orderId = existingOrder.id;
      orderNumber = existingOrder.order_number;
      totalAmount = Number(existingOrder.total_amount);
    } else {
      // Create/prepare internal order using trusted backend RPC as user
      const { data: placed, error: placeErr } = await supabaseUser.rpc('place_customer_order', {
        p_payload: { ...body.order_payload, payment_method: 'razorpay' },
      });
      if (placeErr || !placed) {
        return jsonResponse({ error: placeErr?.message || 'Unable to prepare order.' }, 400, cors);
      }
      orderId = placed.id;
      orderNumber = placed.order_number;
      totalAmount = Number(placed.total_amount);
    }

    const amountPaise = Math.round(totalAmount * 100);
    if (amountPaise <= 0) {
      return jsonResponse({ error: 'Order total must be greater than zero for Razorpay.' }, 400, cors);
    }

    const authBasic = btoa(`${rzpKeyId}:${rzpKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authBasic}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: orderNumber,
        notes: {
          internal_order_id: orderId,
          order_number: orderNumber,
          user_id: authData.user.id,
        },
      }),
    });

    const rzpOrder = await rzpRes.json();
    if (!rzpRes.ok || !rzpOrder?.id) {
      const desc = rzpOrder?.error?.description || 'Failed to create Razorpay order.';
      if (rzpRes.status === 401 || /authentication failed/i.test(desc)) {
        return jsonResponse(
          {
            error:
              'Razorpay API authentication failed. Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Supabase Edge Function Secrets match your Razorpay Test Mode keys.',
          },
          502,
          cors
        );
      }
      return jsonResponse({ error: desc }, 502, cors);
    }

    await supabaseAdmin
      .from('orders')
      .update({ razorpay_order_id: rzpOrder.id })
      .eq('id', orderId);

    await supabaseAdmin
      .from('payments')
      .update({
        razorpay_order_id: rzpOrder.id,
        provider: 'razorpay',
        status: 'created',
        amount: totalAmount,
        currency: 'INR',
      })
      .eq('order_id', orderId);

    return jsonResponse(
      {
        key_id: rzpKeyId,
        razorpay_order_id: rzpOrder.id,
        amount_paise: amountPaise,
        currency: 'INR',
        order_id: orderId,
        order_number: orderNumber,
      },
      200,
      cors
    );
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500, cors);
  }
});
