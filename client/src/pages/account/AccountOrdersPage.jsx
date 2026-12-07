import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, CreditCard, FileText, Package } from 'lucide-react';
import { InvoiceModal } from '../../components/common/InvoiceModal';
import { OrderStatusTimeline } from '../../components/orders/OrderStatusTimeline';
import { LoadingState } from '../../components/ui/StateViews';
import { useStoreConfig } from '../../context/StoreConfigContext';
import { useToast } from '../../context/ToastContext';
import { getMyOrderDetail, listMyOrders } from '../../services/storefront/accountService';
import {
  createRazorpayOrder,
  getCustomerOrderInvoice,
  getRazorpayPublicKey,
  loadRazorpayScript,
  verifyRazorpayPayment,
} from '../../services/storefront/checkoutService';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function AccountOrdersPage() {
  const { business } = useStoreConfig();
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [detailMap, setDetailMap] = useState({});
  const [activeInvoice, setActiveInvoice] = useState(null);

  const loadOrders = () => {
    setLoading(true);
    listMyOrders()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const toggleExpand = async (orderId) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(orderId);
    if (!detailMap[orderId]) {
      try {
        const detail = await getMyOrderDetail(orderId);
        if (detail) setDetailMap((prev) => ({ ...prev, [orderId]: detail }));
      } catch {
        // Ignore transient detail error
      }
    }
  };

  const handleOpenInvoice = async (orderId) => {
    const inv = await getCustomerOrderInvoice(orderId);
    if (!inv) {
      toast.info('Invoice will be available once payment is confirmed.');
      return;
    }
    setActiveInvoice(inv);
  };

  const handleRetryPayment = async (order) => {
    try {
      const ok = await loadRazorpayScript();
      if (!ok || typeof window.Razorpay !== 'function') {
        throw new Error('Unable to load Razorpay Checkout.');
      }
      const rzpOrder = await createRazorpayOrder({ orderId: order.id });
      const rzp = new window.Razorpay({
        key: getRazorpayPublicKey(rzpOrder.key_id),
        amount: rzpOrder.amount_paise,
        currency: rzpOrder.currency,
        name: business.business_name || 'Scoopy Bliss',
        description: `Retry Order ${order.order_number}`,
        order_id: rzpOrder.razorpay_order_id,
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              order_id: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment verified and order confirmed!');
            loadOrders();
          } catch (err) {
            toast.error(err.message);
          }
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.message || 'Unable to retry payment.');
    }
  };

  if (loading) return <LoadingState message="Loading your orders..." />;

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold text-brand-chocolate">My Orders</h1>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-brand-border bg-white p-10 text-center">
          <Package className="mx-auto h-9 w-9 text-brand-pinkDeep" />
          <p className="mt-3 font-heading text-base font-semibold text-brand-chocolate">
            You haven&apos;t placed any orders yet
          </p>
          <Link
            to="/shop"
            className="mt-4 inline-block rounded-full bg-brand-pinkDeep px-5 py-2 text-xs font-semibold text-white"
          >
            Explore Menu
          </Link>
        </div>
      ) : (
        orders.map((order) => {
          const isOpen = expandedId === order.id;
          const detail = detailMap[order.id] || order;
          const canRetry =
            business.razorpay_enabled &&
            order.payment_method === 'razorpay' &&
            ['pending', 'failed'].includes(order.payment_status) &&
            !['Cancelled', 'Refunded'].includes(order.status);

          return (
            <article
              key={order.id}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <button
                type="button"
                onClick={() => toggleExpand(order.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
              >
                <div>
                  <p className="font-heading text-base font-bold text-brand-chocolate">
                    {order.order_number}
                  </p>
                  <p className="text-xs text-brand-taupe">{formatDateTime(order.placed_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-brand-paleBlush px-3 py-1 text-xs font-semibold text-brand-pinkDeep">
                    {order.status}
                  </span>
                  <span className="font-heading text-base font-bold text-brand-chocolate">
                    {formatINR(order.total_amount)}
                  </span>
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </button>

              {isOpen && (
                <div className="mt-5 space-y-5 border-t border-brand-border pt-5">
                  <OrderStatusTimeline
                    currentStatus={detail.status}
                    history={detail.order_status_history || []}
                  />
                  <ul className="divide-y divide-brand-border text-sm">
                    {(detail.order_items || []).map((item) => (
                      <li key={item.id} className="flex justify-between py-2">
                        <span>
                          {item.quantity} × {item.product_name_snapshot}
                          {item.variant_snapshot ? ` (${item.variant_snapshot})` : ''}
                        </span>
                        <span className="font-semibold">{formatINR(item.line_total)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2.5 border-t border-brand-border pt-3">
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => handleRetryPayment(order)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pinkDeep px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Retry Online Payment
                      </button>
                    )}
                    {order.payment_status === 'paid' && business.customer_invoice_download_enabled !== false && (
                      <button
                        type="button"
                        onClick={() => handleOpenInvoice(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-4 py-2 text-xs font-semibold text-brand-chocolate hover:bg-brand-paleBlush"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Download / Print Invoice
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}

      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
}
