import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Truck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateOrderStatus } from '../../services/orderService';
import { listStaffOrders, recordDeliveryAttempt } from '../../services/staffPanelService';
import { formatINR } from '../../utils/formatters';

export function StaffDeliveryPage() {
  const { staffRole, staffRecord, hasPermission } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [issueOrder, setIssueOrder] = useState(null);
  const [issueReason, setIssueReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await listStaffOrders({
        deliveryStaffId:
          staffRole === 'delivery_staff' && staffRecord?.id ? staffRecord.id : null,
      });
      setOrders(
        list.filter((o) =>
          ['Ready for Delivery', 'Out for Delivery', 'Delivered'].includes(o.status)
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to load assigned deliveries.');
    } finally {
      setLoading(false);
    }
  }, [staffRole, staffRecord]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatus = async (ord, nextStatus) => {
    setUpdatingId(ord.id);
    try {
      await updateOrderStatus(ord.id, nextStatus, `Delivery update: ${nextStatus}`);
      toast.success(`Order ${ord.order_number} marked "${nextStatus}".`);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!issueOrder || !issueReason.trim()) return;
    setUpdatingId(issueOrder.id);
    try {
      await recordDeliveryAttempt(issueOrder.id, issueReason);
      toast.info('Delivery attempt / issue recorded.');
      setIssueOrder(null);
      setIssueReason('');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingState message="Loading deliveries..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">
          Delivery Management
        </h2>
        <p className="text-sm text-brand-taupe">
          {staffRole === 'delivery_staff'
            ? 'Your assigned deliveries and customer drop-off details.'
            : 'Monitor active deliveries across delivery staff.'}
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No assigned deliveries"
          description="Orders assigned to you for delivery will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((ord) => {
            const addr = ord.delivery_address_snapshot || {};
            return (
              <article
                key={ord.id}
                className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-card"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-brand-chocolate">
                      {ord.order_number}
                    </span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <p className="text-sm font-semibold text-brand-chocolate">
                    {ord.customer_name_snapshot} · {ord.customer_phone_snapshot || 'No phone'}
                  </p>
                  <div className="flex items-start gap-2 rounded-xl bg-brand-cream/70 p-3 text-xs text-brand-charcoal">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-pinkDeep" />
                    <div>
                      <p>
                        {addr.address_line1}
                        {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                      </p>
                      <p>
                        {addr.city}, {addr.state} {addr.pincode}
                      </p>
                      {addr.delivery_instructions && (
                        <p className="mt-1 font-medium text-brand-chocolate">
                          Instructions: {addr.delivery_instructions}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-brand-taupe">
                    Amount: <strong>{formatINR(ord.total_amount)}</strong> ({ord.payment_status})
                    {ord.delivery_attempt_count > 0 && ` · Attempts: ${ord.delivery_attempt_count}`}
                  </p>
                </div>

                {hasPermission('delivery.update') && ord.status !== 'Delivered' && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-border pt-3">
                    {ord.status === 'Ready for Delivery' && (
                      <Button
                        size="sm"
                        loading={updatingId === ord.id}
                        onClick={() => handleStatus(ord, 'Out for Delivery')}
                      >
                        <Truck className="h-4 w-4" />
                        Mark Out for Delivery
                      </Button>
                    )}
                    {ord.status === 'Out for Delivery' && (
                      <Button
                        size="sm"
                        loading={updatingId === ord.id}
                        onClick={() => handleStatus(ord, 'Delivered')}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Delivered
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setIssueOrder(ord);
                        setIssueReason('');
                      }}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Report Issue
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(issueOrder)}
        onClose={() => setIssueOrder(null)}
        title={issueOrder ? `Report Delivery Issue: ${issueOrder.order_number}` : ''}
      >
        <form onSubmit={handleReportIssue} className="space-y-4">
          <textarea
            rows={3}
            required
            value={issueReason}
            onChange={(e) => setIssueReason(e.target.value)}
            placeholder="Describe delivery attempt or customer unreachable reason..."
            className="w-full rounded-xl border border-brand-border p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIssueOrder(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updatingId === issueOrder?.id}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
