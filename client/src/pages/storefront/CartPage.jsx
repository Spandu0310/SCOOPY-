import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { QuantitySelector } from '../../components/common/QuantitySelector';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { validateCoupon } from '../../services/storefront/checkoutService';
import { formatINR } from '../../utils/formatters';
import { getCustomizationUnitTotal } from '../../utils/pricing';

export function CartPage() {
  const {
    items,
    coupon,
    setCoupon,
    summary,
    updateQuantity,
    updateItemVariant,
    removeFromCart,
    clearCart,
  } = useCart();
  const toast = useToast();

  const [couponInput, setCouponInput] = useState(coupon?.code || '');
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await validateCoupon(couponInput.trim(), summary.subtotal);
      if (res?.valid) {
        setCoupon(res);
        toast.success(res.message || 'Coupon applied!');
      } else {
        setCoupon(null);
        toast.error(res?.message || 'Coupon is not valid for this cart.');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to validate coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-heading text-2xl font-bold text-brand-chocolate">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-brand-taupe">
          Add ice creams, sundaes, waffles, or celebration cakes to get started.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-pinkDeep px-6 py-3 text-sm font-semibold text-white hover:bg-brand-pink"
        >
          Browse Menu
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between border-b border-brand-border pb-4">
        <h1 className="font-heading text-3xl font-bold text-brand-chocolate">Shopping Cart</h1>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-brand-error hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {items.map((item) => {
            const custUnit = getCustomizationUnitTotal(item.customizations);
            const lineTotal = (item.unitPrice + custUnit) * item.quantity;
            return (
              <article
                key={item.key}
                className="flex flex-col gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-brand-paleBlush"
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-brand-pinkDeep">
                      Scoopy
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${item.slug}`}
                    className="font-heading text-base font-semibold text-brand-chocolate hover:text-brand-pinkDeep"
                  >
                    {item.name}
                  </Link>
                  {item.availableVariants?.length > 1 ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <label htmlFor={`var-${item.key}`} className="text-xs text-brand-taupe">
                        Option:
                      </label>
                      <select
                        id={`var-${item.key}`}
                        value={item.variantId || ''}
                        onChange={(e) => updateItemVariant(item.key, e.target.value)}
                        className="rounded-lg border border-brand-border bg-white px-2 py-1 text-xs font-medium text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
                      >
                        {item.availableVariants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.variant_label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    item.variantLabel && (
                      <p className="mt-0.5 text-xs text-brand-taupe">Variant: {item.variantLabel}</p>
                    )
                  )}
                  {item.customizations?.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-xs text-brand-taupe">
                      {item.customizations.map((c, idx) => (
                        <li key={idx}>
                          {c.group_name}: {c.option_name || c.text_value}
                          {Number(c.additional_charge || 0) > 0 &&
                            ` (+${formatINR(c.additional_charge)})`}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-1.5 text-xs font-medium text-brand-charcoal">
                    Unit: {formatINR(item.unitPrice + custUnit)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <QuantitySelector
                    value={item.quantity}
                    max={item.trackInventory ? Math.max(1, item.stockQuantity || 1) : 99}
                    onChange={(qty) => updateQuantity(item.key, qty)}
                  />
                  <div className="flex items-center gap-3">
                    <span className="font-heading text-base font-bold text-brand-chocolate">
                      {formatINR(lineTotal)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-lg p-1.5 text-brand-taupe hover:bg-brand-paleBlush hover:text-brand-error"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="h-fit space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="cart-coupon" className="block text-xs font-semibold text-brand-chocolate">
              Have a Coupon Code?
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="ENTER CODE"
                  className="w-full rounded-xl border border-brand-border py-2 pl-8 pr-3 text-xs font-semibold uppercase focus:border-brand-pinkDeep focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={couponLoading}
                className="rounded-xl bg-brand-chocolate px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pinkDeep disabled:opacity-60"
              >
                {couponLoading ? '...' : 'Apply'}
              </button>
            </div>
            {coupon?.valid && (
              <div className="flex items-center justify-between rounded-xl bg-brand-green/15 px-3 py-2 text-xs text-brand-greenDark">
                <span className="font-semibold">Applied: {coupon.code}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCoupon(null);
                    setCouponInput('');
                  }}
                  aria-label="Remove coupon"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2 border-t border-brand-border pt-4 text-sm">
            <div className="flex justify-between text-brand-charcoal">
              <span>Subtotal</span>
              <span className="font-semibold">{formatINR(summary.subtotal)}</span>
            </div>
            {summary.discountAmount > 0 && (
              <div className="flex justify-between text-brand-greenDark">
                <span>Coupon Discount</span>
                <span className="font-semibold">-{formatINR(summary.discountAmount)}</span>
              </div>
            )}
            {summary.exclusiveTaxTotal > 0 && (
              <div className="flex justify-between text-brand-charcoal">
                <span>GST (Added)</span>
                <span className="font-semibold">{formatINR(summary.exclusiveTaxTotal)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-brand-border pt-3 font-heading text-base font-bold text-brand-chocolate">
              <span>Estimated Total</span>
              <span>{formatINR(summary.grandTotal)}</span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-pinkDeep px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-pink"
          >
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
