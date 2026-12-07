import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { hmacSha256Hex, jsonResponse, timingSafeEqualHex } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') ?? '';

    if (!supabaseUrl || !serviceRoleKey || !webhookSecret) {
      return jsonResponse({ error: 'Webhook configuration missing.' }, 500);
    }

    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const expectedSig = await hmacSha256Hex(webhookSecret, rawBody);

    if (!timingSafeEqualHex(expectedSig, signature)) {
      return jsonResponse({ error: 'Invalid webhook signature.' }, 401);
    }

    const event = JSON.parse(rawBody);
    const eventType = String(event.event || 'unknown');
    const payEntity = event.payload?.payment?.entity || {};
    const orderEntity = event.payload?.order?.entity || {};
    const refundEntity = event.payload?.refund?.entity || {};

    const rzpOrderId = payEntity.order_id || orderEntity.id || null;
    const rzpPaymentId = payEntity.id || refundEntity.payment_id || null;
    const eventId =
      req.headers.get('x-razorpay-event-id') ||
      `${eventType}:${rzpPaymentId || rzpOrderId || ''}:${event.created_at || Date.now()}`;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Idempotency check
    const { data: existingEvent } = await supabaseAdmin
      .from('razorpay_webhook_events')
      .select('id, status')
      .eq('event_id', eventId)
      .maybeSingle();

    if (existingEvent && existingEvent.status === 'processed') {
      return jsonResponse({ received: true, duplicate: true });
    }

    await supabaseAdmin.from('razorpay_webhook_events').upsert(
      {
        event_id: eventId,
        event_type: eventType,
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: rzpPaymentId,
        payload: event,
        status: 'received',
      },
      { onConflict: 'event_id' }
    );

    const markEvent = async (status: string, errMsg: string | null = null) => {
      await supabaseAdmin
        .from('razorpay_webhook_events')
        .update({ status, error_message: errMsg, processed_at: new Date().toISOString() })
        .eq('event_id', eventId);
    };

    if (!rzpOrderId && !rzpPaymentId) {
      await markEvent('ignored', 'No order or payment reference in payload.');
      return jsonResponse({ received: true, ignored: true });
    }

    let orderRow: { id: string; total_amount: number; payment_status: string } | null = null;
    if (rzpOrderId) {
      const { data } = await supabaseAdmin
        .from('orders')
        .select('id, total_amount, payment_status')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();
      orderRow = data;
    }

    if (!orderRow && rzpPaymentId) {
      const { data: payRow } = await supabaseAdmin
        .from('payments')
        .select('order_id')
        .eq('razorpay_payment_id', rzpPaymentId)
        .maybeSingle();
      if (payRow?.order_id) {
        const { data } = await supabaseAdmin
          .from('orders')
          .select('id, total_amount, payment_status')
          .eq('id', payRow.order_id)
          .maybeSingle();
        orderRow = data;
      }
    }

    if (!orderRow) {
      await markEvent('ignored', 'Matching internal order not found.');
      return jsonResponse({ received: true, ignored: true });
    }

    if (eventType === 'payment.authorized') {
      if (orderRow.payment_status !== 'paid') {
        await supabaseAdmin
          .from('payments')
          .update({
            razorpay_payment_id: rzpPaymentId,
            payment_method: payEntity.method || 'razorpay',
            status: 'authorized',
            metadata: payEntity,
          })
          .eq('order_id', orderRow.id);
      }
      await markEvent('processed');
    } else if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const { error: confErr } = await supabaseAdmin.rpc('confirm_paid_order', {
        p_order_id: orderRow.id,
        p_razorpay_order_id: rzpOrderId,
        p_razorpay_payment_id: rzpPaymentId,
        p_payment_method: payEntity.method || 'razorpay',
        p_amount: Number(orderRow.total_amount),
        p_raw_payload: { webhook_event: eventType, event_id: eventId },
      });
      if (confErr) {
        await markEvent('failed', confErr.message);
        return jsonResponse({ error: confErr.message }, 500);
      }
      await markEvent('processed');
    } else if (eventType === 'payment.failed') {
      if (orderRow.payment_status !== 'paid') {
        await supabaseAdmin
          .from('payments')
          .update({
            razorpay_payment_id: rzpPaymentId,
            status: 'failed',
            failure_reason: payEntity.error_description || 'Payment failed',
            metadata: payEntity,
          })
          .eq('order_id', orderRow.id);
        await supabaseAdmin
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', orderRow.id);
      }
      await markEvent('processed');
    } else if (eventType === 'refund.processed') {
      const refundInr = Number(refundEntity.amount || 0) / 100;
      const isFull = refundInr >= Number(orderRow.total_amount);
      await supabaseAdmin
        .from('payments')
        .update({
          refund_status: 'processed',
          refund_amount: refundInr,
          status: isFull ? 'refunded' : 'partially_refunded',
        })
        .eq('order_id', orderRow.id);
      if (isFull) {
        await supabaseAdmin
          .from('orders')
          .update({ payment_status: 'refunded', status: 'Refunded' })
          .eq('id', orderRow.id);
      }
      await markEvent('processed');
    } else if (eventType === 'refund.failed') {
      await supabaseAdmin
        .from('payments')
        .update({ refund_status: 'failed' })
        .eq('order_id', orderRow.id);
      await markEvent('processed');
    } else {
      await markEvent('ignored', `Unhandled event type: ${eventType}`);
    }

    return jsonResponse({ received: true });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Webhook error.' }, 500);
  }
});
