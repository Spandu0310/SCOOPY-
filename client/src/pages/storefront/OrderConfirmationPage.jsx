import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, FileText, Package } from 'lucide-react';
import { InvoiceModal } from '../../components/common/InvoiceModal';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const order = location.state?.order || null;
  const invoice = location.state?.invoice || null;
  const [showInvoice, setShowInvoice] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="rounded-3xl border border-brand-border bg-white p-8 text-center shadow-elevated">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-green/20 text-brand-greenDark">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-heading text-3xl font-bold text-brand-chocolate">
          {order?.payment_status === 'paid' ? 'Payment Verified & Order Confirmed!' : 'Order Placed!'}
        </h1>
        <p className="mt-2 text-sm text-brand-taupe">
          Thank you for ordering from Scoopy Bliss. Your order reference number is:
        </p>
        <p className="mt-3 inline-block rounded-xl bg-brand-paleBlush px-5 py-2 font-heading text-xl font-bold text-brand-pinkDeep">
          {orderNumber}
        </p>

        {order && (
          <div className="mt-6 space-y-2 rounded-2xl border border-brand-border bg-brand-cream/60 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-brand-taupe">Status</span>
              <span className="font-semibold text-brand-chocolate">{order.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-taupe">Payment Status</span>
              <span className="font-semibold uppercase text-brand-chocolate">
                {order.payment_status?.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-taupe">Placed At</span>
              <span className="font-medium text-brand-chocolate">
                {formatDateTime(order.placed_at)}
              </span>
            </div>
            <div className="flex justify-between border-t border-brand-border pt-2 font-heading text-base font-bold text-brand-chocolate">
              <span>Total Amount</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {invoice && (
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-chocolate px-6 py-3 text-sm font-semibold text-white hover:bg-brand-pinkDeep"
            >
              <FileText className="h-4 w-4" />
              View / Download Invoice
            </button>
          )}
          <Link
            to={`/track-order?order=${encodeURIComponent(orderNumber || '')}`}
            className="inline-flex items-center gap-2 rounded-full bg-brand-pinkDeep px-6 py-3 text-sm font-semibold text-white hover:bg-brand-pink"
          >
            <Package className="h-4 w-4" />
            Track Order
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center rounded-full border border-brand-border bg-white px-6 py-3 text-sm font-semibold text-brand-chocolate hover:bg-brand-paleBlush"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      {showInvoice && <InvoiceModal invoice={invoice} onClose={() => setShowInvoice(false)} />}
    </div>
  );
}
