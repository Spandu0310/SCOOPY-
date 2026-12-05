import { useCallback, useEffect, useState } from 'react';
import { Eye, Search, ShoppingBag } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateOrderStatus } from '../../services/orderService';
import {
  assignDeliveryStaff,
  listDeliveryStaffMembers,
  listStaffOrders,
} from '../../services/staffPanelService';
import { formatDateTime, formatINR } from '../../utils/formatters';
import { getAllowedNextStatuses, ORDER_STATUSES } from '../../utils/orderTransitions';

export function StaffOrdersPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [detail, setDetail] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [driverId, setDriverId] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordList, drvList] = await Promise.all([
        listStaffOrders({ search, status: statusFilter }),
        hasPermission('delivery.assign') ? listDeliveryStaffMembers() : Promise.resolve([]),
      ]);
      setOrders(ordList);
      setDrivers(drvList);
    } catch (err) {
      setError(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, hasPermission]);

  useEffect(() => {
    load();
  }, [load]);

  const openOrder = (ord) => {
    setDetail(ord);
    const allowed = getAllowedNextStatuses(ord.status).filter((s) => s !== 'Refunded');
    setNextStatus(allowed[0] || '');
    setNote('');
    setDriverId(ord.assigned_delivery_staff_id || '');
  };

  const handleTransition = async (e) => {
    e.preventDefault();
    if (!detail || !nextStatus) return;
    setSaving(true);
    try {
      await updateOrderStatus(detail.id, nextStatus, note);
      toast.success(`Order ${detail.order_number} updated to "${nextStatus}".`);
      setDetail(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignDriver = async () => {
    if (!detail || !driverId) return;
    setSaving(true);
    try {
      await assignDeliveryStaff(detail.id, driverId);
      toast.success('Delivery staff assigned.');
      setDetail(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">Order Processing</h2>
        <p className="text-sm text-brand-taupe">
          Review incoming orders, confirm preparation, and assign deliveries.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or customer..."
            className="w-full rounded-xl border border-brand-border py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders found" description="Try adjusting your filters." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
              <tr>
                <th className="pb-3 pr-4">Order</th>
                <th className="pb-3 pr-4">Customer</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Delivery Staff</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-brand-paleBlush/20">
                  <td className="py-3.5 pr-4">
                    <p className="font-mono text-xs font-bold text-brand-chocolate">
                      {ord.order_number}
                    </p>
                    <p className="text-[11px] text-brand-taupe">{formatDateTime(ord.placed_at)}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="font-medium">{ord.customer_name_snapshot}</p>
                    <p className="text-xs text-brand-taupe">{ord.customer_phone_snapshot || '—'}</p>
                  </td>
                  <td className="py-3.5 pr-4 font-semibold">{formatINR(ord.total_amount)}</td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge status={ord.status} />
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-brand-charcoal">
                    {ord.assigned_staff?.full_name || 'Unassigned'}
                  </td>
                  <td className="py-3.5 text-right">
                    <Button variant="secondary" size="sm" onClick={() => openOrder(ord)}>
                      <Eye className="h-3.5 w-3.5" />
                      Manage
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Order ${detail.order_number}` : ''}
        size="lg"
      >
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="rounded-xl bg-brand-cream/60 p-4">
              <h4 className="text-xs font-bold uppercase text-brand-taupe">Items &amp; Customizations</h4>
              <ul className="mt-2 divide-y divide-brand-border">
                {(detail.order_items || []).map((it) => (
                  <li key={it.id} className="py-2">
                    <div className="flex justify-between font-semibold">
                      <span>
                        {it.quantity} × {it.product_name_snapshot}
                        {it.variant_snapshot ? ` (${it.variant_snapshot})` : ''}
                      </span>
                      <span>{formatINR(it.line_total)}</span>
                    </div>
                    {Array.isArray(it.customizations_snapshot) && it.customizations_snapshot.length > 0 && (
                      <p className="mt-0.5 text-xs text-brand-taupe">
                        {it.customizations_snapshot
                          .map((c) => `${c.group_name}: ${c.option_name || c.text_value}`)
                          .join(' · ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {detail.notes && (
                <p className="mt-2 rounded-lg bg-white p-2 text-xs text-brand-chocolate">
                  <strong>Order Note:</strong> {detail.notes}
                </p>
              )}
            </div>

            {hasPermission('orders.confirm') && nextStatus && (
              <form onSubmit={handleTransition} className="space-y-3 rounded-xl border border-brand-border p-4">
                <h4 className="text-xs font-bold uppercase text-brand-taupe">Update Status</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    {getAllowedNextStatuses(detail.status)
                      .filter((s) => s !== 'Refunded')
                      .map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional status note"
                    className="rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <Button type="submit" loading={saving} size="sm">
                  Update Order Status
                </Button>
              </form>
            )}

            {hasPermission('delivery.assign') && drivers.length > 0 && (
              <div className="space-y-3 rounded-xl border border-brand-border p-4">
                <h4 className="text-xs font-bold uppercase text-brand-taupe">
                  Assign Delivery Staff
                </h4>
                <div className="flex gap-3">
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="flex-1 rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select delivery staff...</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.staff_code || 'Staff'})
                      </option>
                    ))}
                  </select>
                  <Button type="button" onClick={handleAssignDriver} loading={saving} size="sm">
                    Assign
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
