import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStoreConfig } from '../../context/StoreConfigContext';
import { useToast } from '../../context/ToastContext';
import { listMyAddresses } from '../../services/storefront/accountService';
import {
  createRazorpayOrder,
  getRazorpayPublicKey,
  loadRazorpayScript,
  placeCustomerOrder,
  validateCoupon,
  verifyRazorpayPayment,
} from '../../services/storefront/checkoutService';
import { formatINR } from '../../utils/formatters';
import { getCustomizationUnitTotal, isPincodeServiceable } from '../../utils/pricing';

export function CheckoutPage() {
  const { items, coupon, setCoupon, fulfillmentMethod, setFulfillmentMethod, summary, clearCart } =
    useCart();
  const { business, shipping } = useStoreConfig();
  const { isAuthenticated, profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');

  const [customerName, setCustomerName] = useState(profile?.full_name || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');

  const [address, setAddress] = useState({
    recipient_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: business.operating_city || '',
    state: business.operating_state || 'Karnataka',
    pincode: '',
    delivery_instructions: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [requestedDeliveryDate, setRequestedDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.full_name || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!isAuthenticated) return;
    listMyAddresses()
      .then((list) => {
        setSavedAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setAddress({
            recipient_name: def.recipient_name || '',
            phone: def.phone || '',
            address_line1: def.address_line1 || '',
            address_line2: def.address_line2 || '',
            landmark: def.landmark || '',
            city: def.city || '',
            state: def.state || 'Karnataka',
            pincode: def.pincode || '',
            delivery_instructions: def.delivery_instructions || '',
          });
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setAddress({
      recipient_name: addr.recipient_name || '',
      phone: addr.phone || '',
      address_line1: addr.address_line1 || '',
      address_line2: addr.address_line2 || '',
      landmark: addr.landmark || '',
      city: addr.city || '',
      state: addr.state || 'Karnataka',
      pincode: addr.pincode || '',
      delivery_instructions: addr.delivery_instructions || '',
    });
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await validateCoupon(couponInput.trim(), summary.subtotal);
      if (res?.valid) {
        setCoupon(res);
        toast.success(res.message || 'Coupon applied!');
      } else {
        setCoupon(null);
        toast.error(res?.message || 'Invalid coupon.');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const canPlaceOrder =
    business.is_open_for_orders &&
    ((fulfillmentMethod === 'delivery' && shipping.is_delivery_enabled) ||
      (fulfillmentMethod === 'pickup' && shipping.is_pickup_enabled));

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!isAuthenticated) {
      setError('Please sign in to your customer account to place an order.');
      return;
    }
    if (!canPlaceOrder) {
      setError('Online ordering or the selected fulfillment option is currently unavailable.');
      return;
    }

    if (fulfillmentMethod === 'delivery' && !isPincodeServiceable(address.pincode, shipping)) {
      setError(`Sorry, delivery is not available for pincode ${address.pincode}.`);
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const payload = {
        idempotency_key: idempotencyKey,
        fulfillment_method: fulfillmentMethod,
        payment_method: paymentMethod,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        delivery_address:
          fulfillmentMethod === 'delivery'
            ? {
                ...address,
                recipient_name: address.recipient_name || customerName,
                phone: address.phone || customerPhone,
              }
            : {},
        coupon_code: coupon?.valid ? coupon.code : null,
        requested_delivery_date: requestedDeliveryDate || null,
        notes,
        items: items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
          customizations: item.customizations || [],
        })),
      };

      if (paymentMethod === 'razorpay') {
        const scriptOk = await loadRazorpayScript();
        if (!scriptOk || typeof window.Razorpay !== 'function') {
          throw new Error('Unable to load Razorpay Checkout. Please check your connection.');
        }

        const rzpOrder = await createRazorpayOrder({ orderPayload: payload });
        const rzpKey = getRazorpayPublicKey(rzpOrder.key_id);
        if (!rzpKey || !rzpOrder?.razorpay_order_id) {
          throw new Error('Razorpay order initialization returned incomplete checkout parameters.');
        }

        await new Promise((resolve, reject) => {
          const rzp = new window.Razorpay({
            key: rzpKey,
            amount: rzpOrder.amount_paise,
            currency: rzpOrder.currency,
            name: business.business_name || 'Scoopy Bliss',
            description: `Order ${rzpOrder.order_number}`,
            order_id: rzpOrder.razorpay_order_id,
            prefill: {
              name: customerName,
              email: customerEmail,
              contact: customerPhone,
            },
            theme: { color: '#C9366C' },
            handler: async (response) => {
              try {
                const verified = await verifyRazorpayPayment({
                  order_id: rzpOrder.order_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                });
                clearCart();
                toast.success(`Payment verified! Order ${rzpOrder.order_number} confirmed.`);
                navigate(`/order-confirmation/${rzpOrder.order_number}`, {
                  state: { order: verified.order, invoice: verified.invoice },
                  replace: true,
                });
                resolve();
              } catch (verErr) {
                reject(verErr);
              }
            },
            modal: {
              ondismiss: () => {
                reject(
                  new Error(
                    `Checkout closed. Order ${rzpOrder.order_number} is saved as Pending Payment — you can retry payment anytime from My Orders.`
                  )
                );
              },
            },
          });
          rzp.on('payment.failed', (resp) => {
            reject(
              new Error(
                resp?.error?.description ||
                  `Payment failed for order ${rzpOrder.order_number}. You can retry payment in My Orders.`
              )
            );
          });
          rzp.open();
        });
        return;
      }

      const orderResult = await placeCustomerOrder(payload);
      const receiptOrder = {
        ...orderResult,
        payment_method: paymentMethod,
        fulfillment_method: fulfillmentMethod,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        delivery_address: payload.delivery_address,
        coupon_code: payload.coupon_code,
        items: items.map((item) => {
          const custTotal = getCustomizationUnitTotal(item.customizations);
          const unitPlusCust = Number(item.unitPrice || 0) + custTotal;
          return {
            product_name: item.name,
            variant: item.variantLabel || '',
            quantity: item.quantity,
            unit_price: item.unitPrice,
            customization_total: custTotal,
            tax_rate: item.taxRatePercent || 0,
            line_total: unitPlusCust * item.quantity,
          };
        }),
      };
      clearCart();
      toast.success(`Order ${orderResult.order_number} placed!`);
      navigate(`/order-confirmation/${orderResult.order_number}`, {
        state: { order: receiptOrder },
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-brand-taupe">Add treats to your cart before checking out.</p>
        <Link
          to="/shop"
          className="mt-5 inline-block rounded-full bg-brand-pinkDeep px-6 py-2.5 text-sm font-semibold text-white"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-brand-chocolate">Checkout</h1>

      {!isAuthenticated && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-paleBlush/60 p-4 text-sm text-brand-chocolate">
          <span>Please sign in to your Scoopy Bliss account to complete checkout.</span>
          <Link
            to="/login"
            state={{ from: '/checkout' }}
            className="rounded-full bg-brand-pinkDeep px-5 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
          >
            Sign In to Checkout
          </Link>
        </div>
      )}

      {!business.is_open_for_orders && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#F2C3C5] bg-[#FFF5F5] p-4 text-sm text-[#8D1E24]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Online ordering is currently paused</p>
            <p className="mt-0.5 text-xs">
              The store administrator must enable &ldquo;Open for Orders&rdquo; in Admin Settings before orders can be placed.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#F2C3C5] bg-[#FFF5F5] p-4 text-sm text-[#8D1E24]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {/* Customer Contact */}
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">
              1. Contact Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91..."
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Email (for order lookup)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Fulfillment & Address */}
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">
              2. Fulfillment &amp; Address
            </h2>

            <div className="mt-4 flex flex-wrap gap-3">
              {shipping.is_delivery_enabled && (
                <button
                  type="button"
                  onClick={() => setFulfillmentMethod('delivery')}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${
                    fulfillmentMethod === 'delivery'
                      ? 'border-brand-pinkDeep bg-brand-paleBlush text-brand-pinkDeep'
                      : 'border-brand-border bg-white text-brand-chocolate'
                  }`}
                >
                  Home Delivery
                </button>
              )}
              {shipping.is_pickup_enabled && (
                <button
                  type="button"
                  onClick={() => setFulfillmentMethod('pickup')}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${
                    fulfillmentMethod === 'pickup'
                      ? 'border-brand-pinkDeep bg-brand-paleBlush text-brand-pinkDeep'
                      : 'border-brand-border bg-white text-brand-chocolate'
                  }`}
                >
                  Store Pickup
                </button>
              )}
              {!shipping.is_delivery_enabled && !shipping.is_pickup_enabled && (
                <p className="text-xs text-brand-error">
                  Delivery and Pickup are both disabled in Admin Shipping Settings.
                </p>
              )}
            </div>

            {fulfillmentMethod === 'delivery' && shipping.is_delivery_enabled && (
              <div className="mt-5 space-y-4">
                {savedAddresses.length > 0 && (
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-brand-taupe">
                      Saved Addresses
                    </span>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={`rounded-xl border p-3 text-left text-xs ${
                            selectedAddressId === addr.id
                              ? 'border-brand-pinkDeep bg-brand-paleBlush'
                              : 'border-brand-border bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-brand-chocolate">
                            <MapPin className="h-3.5 w-3.5 text-brand-pinkDeep" />
                            {addr.label || 'Address'}
                          </div>
                          <p className="mt-1 text-brand-charcoal">
                            {addr.address_line1}, {addr.city} - {addr.pincode}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">Address Line 1 *</label>
                    <input
                      type="text"
                      required
                      value={address.address_line1}
                      onChange={(e) => setAddress({ ...address, address_line1: e.target.value })}
                      className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Address Line 2</label>
                    <input
                      type="text"
                      value={address.address_line2}
                      onChange={(e) => setAddress({ ...address, address_line2: e.target.value })}
                      className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Landmark</label>
                    <input
                      type="text"
                      value={address.landmark}
                      onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                      className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">City *</label>
                    <input
                      type="text"
                      required
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Pincode *</label>
                    <input
                      type="text"
                      required
                      value={address.pincode}
                      onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                      className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Preferred Delivery / Pickup Date
                </label>
                <input
                  type="date"
                  value={requestedDeliveryDate}
                  onChange={(e) => setRequestedDeliveryDate(e.target.value)}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Order Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional celebration or delivery note"
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">
              3. Payment Option
            </h2>
            <div className="mt-3 space-y-2.5">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-brand-border p-3.5">
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div>
                  <span className="block text-sm font-semibold text-brand-chocolate">
                    Cash on Delivery (COD)
                  </span>
                  <span className="text-xs text-brand-taupe">
                    Pay when your desserts arrive
                  </span>
                </div>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-brand-border p-3.5">
                <input
                  type="radio"
                  name="payment_method"
                  value="razorpay"
                  checked={paymentMethod === 'razorpay'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div>
                  <span className="block text-sm font-semibold text-brand-chocolate">
                    Pay Securely with Razorpay ({business.razorpay_mode === 'live' ? 'Live' : 'Test Mode'})
                  </span>
                  <span className="text-xs text-brand-taupe">
                    UPI, Debit/Credit Cards, NetBanking &amp; Wallets
                  </span>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Order Summary</h2>
          <ul className="divide-y divide-brand-border text-xs">
            {items.map((item) => {
              const cust = getCustomizationUnitTotal(item.customizations);
              return (
                <li key={item.key} className="flex justify-between gap-3 py-2.5">
                  <div>
                    <p className="font-semibold text-brand-chocolate">
                      {item.quantity} × {item.name}
                    </p>
                    {item.variantLabel && <p className="text-brand-taupe">{item.variantLabel}</p>}
                  </div>
                  <span className="font-semibold text-brand-chocolate">
                    {formatINR((item.unitPrice + cust) * item.quantity)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              className="flex-1 rounded-xl border border-brand-border px-3 py-2 text-xs uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="rounded-xl bg-brand-chocolate px-3.5 py-2 text-xs font-semibold text-white"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2 border-t border-brand-border pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatINR(summary.subtotal)}</span>
            </div>
            {summary.discountAmount > 0 && (
              <div className="flex justify-between text-brand-greenDark">
                <span>Discount</span>
                <span>-{formatINR(summary.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{summary.deliveryFee > 0 ? formatINR(summary.deliveryFee) : 'Free'}</span>
            </div>
            {summary.exclusiveTaxTotal > 0 && (
              <div className="flex justify-between">
                <span>GST</span>
                <span>{formatINR(summary.exclusiveTaxTotal)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-brand-border pt-3 font-heading text-lg font-bold text-brand-chocolate">
              <span>Total</span>
              <span>{formatINR(summary.grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !canPlaceOrder}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-pinkDeep px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-pink disabled:cursor-not-allowed disabled:bg-brand-border disabled:text-brand-taupe"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? paymentMethod === 'razorpay'
                ? 'Opening Razorpay...'
                : 'Placing Order...'
              : paymentMethod === 'razorpay'
                ? 'Pay Now & Place Order'
                : 'Place Order'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-brand-taupe">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-greenDark" />
            Stock &amp; totals are verified server-side on order placement.
          </p>
        </aside>
      </form>
    </div>
  );
}
