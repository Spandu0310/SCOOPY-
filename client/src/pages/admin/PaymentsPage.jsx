import { useCallback, useEffect, useState } from 'react';
import { CreditCard, FileText, RefreshCcw, Search } from 'lucide-react';
import { InvoiceModal } from '../../components/common/InvoiceModal';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  getOrGenerateOrderInvoice,
  initiateRazorpayRefund,
  listAdminPayments,
  listWebhookEvents,
  markCodCollected,
} from '../../services/paymentService';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function PaymentsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('payments');
  const [payments, setPayments] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [payRows, whRows] = await Promise.all([
        listAdminPayments({ search, status: statusFilter, dateFrom, dateTo }),
        listWebhookEvents(40),
      ]);
      setPayments(payRows);
      setWebhooks(whRows);
    } catch (err) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpenInvoice = async (orderId) => {
    try {
      const inv = await getOrGenerateOrderInvoice(orderId);
      setInvoiceModalData(inv);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setProcessing(true);
    try {
      await initiateRazorpayRefund({
        paymentId: refundTarget.id,
        amountInr: refundAmount ? Number(refundAmount) : undefined,
        reason: refundReason,
      });
      toast.success('Refund initiated with Razorpay.');
      setRefundTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Payments, Refunds &amp; Invoices
          </h2>
          <p className="text-sm text-brand-taupe">
            Monitor Razorpay transactions, COD collections, webhook logs, and generate invoices.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'payments'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate'
            }`}
          >
            Payment Transactions ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('webhooks')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'webhooks'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate'
            }`}
          >
            Webhook Logs ({webhooks.length})
          </button>
        </div>
      </div>

      {tab === 'payments' && (
        <>
          <div className="grid gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order #, RZP ID, customer..."
                className="w-full rounded-xl border border-brand-border py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="created">Created</option>
              <option value="authorized">Authorized</option>
              <option value="paid">Paid</option>
              <option value="cod_pending">COD Pending</option>
              <option value="failed">Failed</option>
              <option value="refund_pending">Refund Pending</option>
              <option value="partially_refunded">Partially Refunded</option>
              <option value="refunded">Refunded</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>

          {loading ? (
            <LoadingState message="Loading payment records..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payment records yet"
              description="Online Razorpay and COD payment records will appear here once orders are placed."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-brand-border uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Order</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Razorpay IDs</th>
                    <th className="pb-3 pr-4">Method</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-mono font-bold text-brand-chocolate">
                        {p.orders?.order_number || p.order_id.slice(0, 8)}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold">{p.orders?.customer_name_snapshot || 'Guest'}</p>
                        <p className="text-[11px] text-brand-taupe">{p.orders?.customer_email_snapshot}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-brand-taupe">
                        <div>{p.razorpay_order_id || '—'}</div>
                        <div>{p.razorpay_payment_id || ''}</div>
                      </td>
                      <td className="py-3 pr-4 uppercase">{p.payment_method || '—'}</td>
                      <td className="py-3 pr-4 font-semibold">{formatINR(p.amount)}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 pr-4 text-brand-taupe">{formatDateTime(p.created_at)}</td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleOpenInvoice(p.order_id)}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Invoice
                          </Button>
                          {p.status === 'cod_pending' && (
                            <Button
                              size="sm"
                              onClick={async () => {
                                await markCodCollected(p.order_id);
                                toast.success('COD marked collected.');
                                await load();
                              }}
                            >
                              Mark Paid
                            </Button>
                          )}
                          {p.status === 'paid' && p.razorpay_payment_id && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setRefundTarget(p);
                                setRefundAmount(String(p.amount));
                                setRefundReason('');
                              }}
                            >
                              <RefreshCcw className="h-3.5 w-3.5" />
                              Refund
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'webhooks' && (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          {webhooks.length === 0 ? (
            <EmptyState
              icon={RefreshCcw}
              title="No webhook events received yet"
              description="Verified Razorpay webhook deliveries will be logged here idempotently."
            />
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-brand-border uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3 pr-4">Event ID</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4">Razorpay Order</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {webhooks.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 pr-4 text-brand-taupe">{formatDateTime(w.created_at)}</td>
                    <td className="py-2.5 pr-4 font-mono">{w.event_id}</td>
                    <td className="py-2.5 pr-4 font-semibold text-brand-pinkDeep">{w.event_type}</td>
                    <td className="py-2.5 pr-4 font-mono">{w.razorpay_order_id || '—'}</td>
                    <td className="py-2.5">{w.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={refundTarget ? `Refund Payment (${refundTarget.razorpay_payment_id})` : ''}
      >
        <form onSubmit={handleRefundSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Refund Amount (INR) *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              max={refundTarget?.amount}
              required
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Reason *</label>
            <input
              type="text"
              required
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Customer cancellation / damaged item"
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={processing}>
              Initiate Refund
            </Button>
          </div>
        </form>
      </Modal>

      <InvoiceModal invoice={invoiceModalData} onClose={() => setInvoiceModalData(null)} />
    </div>
  );
}
