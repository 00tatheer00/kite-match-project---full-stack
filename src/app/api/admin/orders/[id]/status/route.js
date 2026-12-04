import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { findOrder } from '@/lib/orders';
import { sendStatusUpdateEmail } from '@/lib/email';
import { ORDER_STATUSES } from '@/lib/constants';
import { handleRouteError, jsonError, readJson, requireAdmin } from '@/lib/http';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/orders/:id/status   body: { status, cancelReason? }
const MAX_REASON = 500;
// Postgres/PostgREST errors when the cancelReason column has not been added yet.
const missingColumn = (e) => e && (e.code === '42703' || e.code === 'PGRST204' || /cancelReason/i.test(e.message || ''));
export async function PATCH(request, context) {
  const { response } = requireAdmin(request);
  if (response) return response;

  const id = (await context.params)?.id;
  if (!id) return jsonError('Order ID required', 400);

  try {
    const { status, cancelReason } = await readJson(request);
    if (!ORDER_STATUSES.includes(status)) {
      return jsonError(`Invalid status. Allowed: ${ORDER_STATUSES.join(', ')}`, 400);
    }

    const existing = await findOrder(id);
    if (!existing) return jsonError('Order not found', 404);

    const reason = typeof cancelReason === 'string' ? cancelReason.trim().slice(0, MAX_REASON) : '';
    if (status === 'cancelled' && reason.length < 3) {
      return jsonError('Please write the reason for cancelling this order.', 400);
    }

    // No-op: don't touch the row or email the customer again.
    if (existing.status === status) return NextResponse.json(existing);

    const sb = getSupabaseAdmin();
    const base = { status, updatedAt: new Date().toISOString() };
    // Cancelling stores the reason; any other status clears it.
    let { data: order, error } = await sb
      .from('orders')
      .update({ ...base, cancelReason: status === 'cancelled' ? reason : null })
      .eq('id', existing.id)
      .select()
      .single();
    let reasonSaved = true;
    if (error && missingColumn(error)) {
      // Column not created yet (see supabase/migrations): still change the status.
      console.error('[admin/orders/status] cancelReason column missing; run the migration.');
      reasonSaved = false;
      ({ data: order, error } = await sb.from('orders').update(base).eq('id', existing.id).select().single());
    }
    if (error || !order) {
      console.error('[admin/orders/status] update failed:', error?.message);
      return jsonError('Failed to update order status', 503);
    }

    // Awaited so the email is not cut off when the serverless function freezes.
    const emailed = await sendStatusUpdateEmail(order).catch((err) => {
      console.error('[admin/orders/status] email failed:', err);
      return false;
    });

    return NextResponse.json({ ...order, customerNotified: Boolean(emailed), reasonSaved });
  } catch (err) {
    return handleRouteError(err, 'update order status');
  }
}

export { PATCH as PUT };
