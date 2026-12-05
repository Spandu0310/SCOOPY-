import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import { OrderStatusTimeline } from '../../components/orders/OrderStatusTimeline';
import { trackGuestOrder } from '../../services/storefront/checkoutService';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setSearched(true);
    try {
      const res = await trackGuestOrder(orderNumber, contact);
      setOrder(res);
      if (!res) {
        setError('No matching order found. Please check your order number and phone/email.');
      }
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Unable to track order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Track Your Order</h1>
            <p className="text-xs text-brand-taupe">
              Enter your order number (e.g. SB-2026...) and the email or phone used at checkout.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order Number"
            className="rounded-xl border border-brand-border px-3.5 py-2.5 text-sm uppercase focus:border-brand-pinkDeep focus:outline-none"
          />
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Phone or Email"
            className="rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-pinkDeep px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>

        {error && searched && (
          <p className="mt-4 rounded-xl bg-[#FFF5F5] p-3.5 text-sm font-medium text-[#8D1E24]">
            {error}
          </p>
        )}

        {order && (
          <div className="mt-8 space-y-6 border-t border-brand-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold text-brand-chocolate">
                  {order.order_number}
                </h2>
                <p className="text-xs text-brand-taupe">
                  Placed on {formatDateTime(order.placed_at)}
                </p>
              </div>
              <span className="rounded-full bg-brand-paleBlush px-3.5 py-1 text-xs font-bold text-brand-pinkDeep">
                {order.status}
              </span>
            </div>

            <OrderStatusTimeline currentStatus={order.status} history={order.history || []} />

            <div className="rounded-2xl border border-brand-border p-4">
              <h3 className="font-heading text-sm font-bold text-brand-chocolate">Items</h3>
              <ul className="mt-3 divide-y divide-brand-border text-sm">
                {(order.items || []).map((item) => (
                  <li key={item.id} className="flex justify-between py-2">
                    <span>
                      {item.quantity} × {item.product_name_snapshot}
                      {item.variant_snapshot ? ` (${item.variant_snapshot})` : ''}
                    </span>
                    <span className="font-semibold">{formatINR(item.line_total)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-brand-border pt-3 font-heading text-base font-bold text-brand-chocolate">
                <span>Total</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
