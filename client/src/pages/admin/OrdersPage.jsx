import { useCallback, useEffect, useState } from 'react';
import { Eye, Search, ShoppingBag } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { getOrderDetails, listOrders, updateOrderStatus } from '../../services/orderService';
import { formatDateTime, formatINR } from '../../utils/formatters';
import {
  getAllowedNextStatuses,
  ORDER_STATUSES,
  requiresTransitionConfirmation,
} from '../../utils/orderTransitions';

export function OrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listOrders({
        search: debouncedSearch,
        status: statusFilter,
        dateFrom,
        dateTo,
        page,
        pageSize,
      });
      setOrders(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrder = async (orderId) => {
    setDetailLoading(true);
    try {
      const data = await getOrderDetails(orderId);
      setDetail(data);
      const allowed = getAllowedNextStatuses(data.order.status);
      setNextStatus(allowed[0] || '');
      setStatusNote('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const applyStatusUpdate = async () => {
    if (!detail?.order || !nextStatus) return;
    setUpdatingStatus(true);
    try {
      await updateOrderStatus(detail.order.id, nextStatus, statusNote);
      toast.success(`Order status updated to "${nextStatus}".`);
      setConfirmOpen(false);
      await Promise.all([openOrder(detail.order.id), loadOrders()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusSubmit = (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    if (requiresTransitionConfirmation(nextStatus)) {
      setConfirmOpen(true);
    } else {
      applyStatusUpdate();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">Order Management</h2>
        <p className="text-sm text-brand-taupe">
          Inspect orders, immutable item &amp; customization snapshots, status history, and controlled transitions.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order # or customer..."
            aria-label="Search orders"
            className="w-full rounded-xl border border-brand-border py-2 pl-10 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by order status"
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From date"
          className="rounded-xl border border-brand-border px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="To date"
          className="rounded-xl border border-brand-border px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
        />
      </div>

      {loading ? (
        <LoadingState message="Loading orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description="There are currently no orders in the database matching your filters. Customer ordering is out of scope for Phase 1."
        />
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Order #</th>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Payment</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3 pr-4">Placed At</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-brand-paleBlush/20">
                    <td className="py-3.5 pr-4 font-mono font-semibold text-brand-chocolate">
                      {order.order_number}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-brand-chocolate">{order.customer_name_snapshot}</p>
                      <p className="text-xs text-brand-taupe">{order.customer_phone_snapshot || order.customer_email_snapshot || '—'}</p>
                    </td>
                    <td className="py-3.5 pr-4"><StatusBadge status={order.status} /></td>
                    <td className="py-3.5 pr-4"><StatusBadge status={order.payment_status} /></td>
                    <td className="py-3.5 pr-4 font-semibold text-brand-chocolate">
                      {formatINR(order.total_amount)}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-brand-taupe">
                      {formatDateTime(order.placed_at)}
                    </td>
                    <td className="py-3.5 text-right">
                      <Button variant="secondary" size="sm" onClick={() => openOrder(order.id)}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
      )}

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(detail) || detailLoading}
        onClose={() => setDetail(null)}
        title={detail ? `Order ${detail.order.order_number}` : 'Loading Order...'}
        size="xl"
      >
        {detailLoading ? (
          <LoadingState message="Loading order details..." />
        ) : (
          detail && (
            <div className="space-y-6 text-sm">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-brand-border bg-brand-cream/50 p-4">
                  <h3 className="font-heading text-xs font-bold uppercase text-brand-taupe">
                    Customer Snapshot
                  </h3>
                  <p className="mt-2 font-semibold text-brand-chocolate">
                    {detail.order.customer_name_snapshot}
                  </p>
                  <p className="text-xs text-brand-charcoal">
                    {detail.order.customer_email_snapshot || 'No email'} ·{' '}
                    {detail.order.customer_phone_snapshot || 'No phone'}
                  </p>
                  {detail.order.delivery_address_snapshot &&
                    Object.keys(detail.order.delivery_address_snapshot).length > 0 && (
                      <p className="mt-2 text-xs text-brand-charcoal">
                        {Object.values(detail.order.delivery_address_snapshot).filter(Boolean).join(', ')}
                      </p>
                    )}
                </div>

                <div className="rounded-xl border border-brand-border bg-brand-cream/50 p-4">
                  <h3 className="font-heading text-xs font-bold uppercase text-brand-taupe">
                    Order Totals &amp; Status
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusBadge status={detail.order.status} />
                    <StatusBadge status={detail.order.payment_status} />
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatINR(detail.order.subtotal_amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount {detail.order.coupon_code_snapshot ? `(${detail.order.coupon_code_snapshot})` : ''}</span>
                      <span>-{formatINR(detail.order.discount_amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax (GST Snapshot)</span>
                      <span>{formatINR(detail.order.tax_amount ?? 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Fee</span>
                      <span>{formatINR(detail.order.delivery_fee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-brand-border pt-1 font-bold text-brand-chocolate">
                      <span>Total</span>
                      <span>{formatINR(detail.order.total_amount)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items Snapshot */}
              <div>
                <h3 className="font-heading text-sm font-bold text-brand-chocolate">
                  Order Items (Immutable Snapshot)
                </h3>
                <div className="mt-2 overflow-x-auto rounded-xl border border-brand-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brand-cream/70 uppercase text-brand-taupe">
                      <tr>
                        <th className="p-3">Item</th>
                        <th className="p-3">Qty</th>
                        <th className="p-3">Unit</th>
                        <th className="p-3">Customizations</th>
                        <th className="p-3 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {detail.items.map((item) => (
                        <tr key={item.id}>
                          <td className="p-3">
                            <p className="font-semibold text-brand-chocolate">{item.product_name_snapshot}</p>
                            {item.variant_snapshot && (
                              <p className="text-brand-taupe">{item.variant_snapshot}</p>
                            )}
                            {item.sku_snapshot && (
                              <p className="font-mono text-[11px] text-brand-taupe">SKU: {item.sku_snapshot}</p>
                            )}
                          </td>
                          <td className="p-3">{item.quantity}</td>
                          <td className="p-3">{formatINR(item.unit_price)}</td>
                          <td className="p-3">
                            {Array.isArray(item.customizations_snapshot) && item.customizations_snapshot.length > 0 ? (
                              <ul className="space-y-0.5">
                                {item.customizations_snapshot.map((c, idx) => (
                                  <li key={idx}>
                                    {c.group || 'Option'}: {c.name || c.value}{' '}
                                    {c.charge ? `(+${formatINR(c.charge)})` : ''}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="p-3 text-right font-semibold">{formatINR(item.line_total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Controlled Status Transition */}
              {getAllowedNextStatuses(detail.order.status).length > 0 && (
                <form
                  onSubmit={handleStatusSubmit}
                  className="rounded-xl border border-brand-border bg-brand-paleBlush/40 p-4 space-y-3"
                >
                  <h3 className="font-heading text-sm font-bold text-brand-chocolate">
                    Update Order Status
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      aria-label="Next order status"
                      className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
                    >
                      {getAllowedNextStatuses(detail.order.status).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional status note..."
                      className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm sm:col-span-2"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" loading={updatingStatus}>
                      Update Status
                    </Button>
                  </div>
                </form>
              )}

              {/* Status History */}
              <div>
                <h3 className="font-heading text-sm font-bold text-brand-chocolate">Status History</h3>
                {detail.history.length === 0 ? (
                  <p className="mt-2 text-xs text-brand-taupe">No status transitions recorded yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {detail.history.map((h) => (
                      <li
                        key={h.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-brand-chocolate">
                            {h.from_status ? `${h.from_status} → ${h.to_status}` : h.to_status}
                          </span>
                          {h.note && <span className="ml-2 text-brand-charcoal">({h.note})</span>}
                          <p className="text-[11px] text-brand-taupe">
                            By {h.changed_by_name || 'System'}
                          </p>
                        </div>
                        <span className="text-brand-taupe">{formatDateTime(h.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        )}
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={applyStatusUpdate}
        loading={updatingStatus}
        title="Confirm Status Change"
        confirmLabel={`Mark as ${nextStatus}`}
        variant={nextStatus === 'Delivered' ? 'primary' : 'danger'}
        message={`Are you sure you want to change order ${detail?.order?.order_number} to "${nextStatus}"? This action will be recorded in the order history.`}
      />
    </div>
  );
}
