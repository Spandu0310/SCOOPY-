import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChefHat } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateOrderStatus } from '../../services/orderService';
import { listStaffOrders } from '../../services/staffPanelService';
import { formatDateTime } from '../../utils/formatters';

export function StaffKitchenPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const all = await listStaffOrders();
      setOrders(
        all.filter((o) => ['Order Confirmed', 'Preparing', 'Ready for Delivery'].includes(o.status))
      );
    } catch (err) {
      setError(err.message || 'Failed to load kitchen queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkStatus = async (order, nextStatus) => {
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus, `Kitchen updated to ${nextStatus}`);
      toast.success(`Order ${order.order_number} marked "${nextStatus}".`);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingState message="Loading kitchen preparation queue..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">
          Kitchen &amp; Preparation Queue
        </h2>
        <p className="text-sm text-brand-taupe">
          Inspect product flavours, sizes, toppings, sauces, cake decorations, and birthday messages.
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title="Kitchen queue is clear"
          description="Confirmed orders and orders in preparation will appear here automatically."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((ord) => (
            <article
              key={ord.id}
              className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-brand-border pb-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-brand-chocolate">
                      {ord.order_number}
                    </p>
                    <p className="text-[11px] text-brand-taupe">{formatDateTime(ord.placed_at)}</p>
                  </div>
                  <StatusBadge status={ord.status} />
                </div>

                <ul className="mt-3 space-y-2.5 text-sm">
                  {(ord.order_items || []).map((item) => (
                    <li key={item.id} className="rounded-xl bg-brand-cream/60 p-3">
                      <p className="font-semibold text-brand-chocolate">
                        {item.quantity} × {item.product_name_snapshot}
                        {item.variant_snapshot ? ` — ${item.variant_snapshot}` : ''}
                      </p>
                      {Array.isArray(item.customizations_snapshot) &&
                        item.customizations_snapshot.length > 0 && (
                          <ul className="mt-1 space-y-0.5 text-xs text-brand-charcoal">
                            {item.customizations_snapshot.map((c, idx) => (
                              <li key={idx}>
                                • <strong>{c.group_name}:</strong> {c.option_name || c.text_value}
                              </li>
                            ))}
                          </ul>
                        )}
                    </li>
                  ))}
                </ul>

                {ord.notes && (
                  <p className="mt-3 rounded-xl bg-brand-paleBlush/60 p-2.5 text-xs text-brand-chocolate">
                    <strong>Prep Note:</strong> {ord.notes}
                  </p>
                )}
              </div>

              {hasPermission('kitchen.update') && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-border pt-3">
                  {ord.status === 'Order Confirmed' && hasPermission('orders.confirm') && (
                    <Button
                      size="sm"
                      loading={updatingId === ord.id}
                      onClick={() => handleMarkStatus(ord, 'Preparing')}
                    >
                      Start Preparing
                    </Button>
                  )}
                  {ord.status === 'Preparing' && (
                    <Button
                      size="sm"
                      loading={updatingId === ord.id}
                      onClick={() => handleMarkStatus(ord, 'Ready for Delivery')}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Ready for Delivery
                    </Button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
