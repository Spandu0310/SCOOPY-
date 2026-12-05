import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../../utils/formatters';
import { getCustomizationUnitTotal } from '../../utils/pricing';
import { QuantitySelector } from './QuantitySelector';

export function CartDrawer() {
  const {
    items,
    itemCount,
    summary,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-brand-chocolate/40 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-brand-cream shadow-elevated"
      >
        <div className="flex items-center justify-between border-b border-brand-border bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-brand-pinkDeep" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">
              Your Cart ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-brand-taupe hover:bg-brand-paleBlush hover:text-brand-chocolate"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 font-heading text-base font-semibold text-brand-chocolate">
                Your scoop bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-brand-taupe">
                Explore our freshly crafted ice creams, sundaes, waffles, and cakes to add treats.
              </p>
              <Link
                to="/shop"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-pinkDeep px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-pink"
              >
                Browse Menu
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const custUnit = getCustomizationUnitTotal(item.customizations);
                const linePrice = (item.unitPrice + custUnit) * item.quantity;
                return (
                  <li
                    key={item.key}
                    className="flex gap-3.5 rounded-2xl border border-brand-border bg-white p-3.5 shadow-card"
                  >
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-paleBlush"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-brand-pinkDeep">
                          Scoopy
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className="truncate font-heading text-sm font-semibold text-brand-chocolate hover:text-brand-pinkDeep"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={`Remove ${item.name}`}
                          className="text-brand-taupe hover:text-brand-error"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {item.variantLabel && (
                        <p className="mt-0.5 text-xs text-brand-taupe">{item.variantLabel}</p>
                      )}

                      {item.customizations?.length > 0 && (
                        <p className="mt-1 text-[11px] leading-snug text-brand-taupe">
                          {item.customizations
                            .map((c) => c.option_name || (c.text_value ? `"${c.text_value}"` : ''))
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <QuantitySelector
                          size="sm"
                          value={item.quantity}
                          max={item.trackInventory ? Math.max(1, item.stockQuantity || 1) : 99}
                          onChange={(qty) => updateQuantity(item.key, qty)}
                        />
                        <span className="font-heading text-sm font-bold text-brand-chocolate">
                          {formatINR(linePrice)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-brand-border bg-white p-5">
            <div className="flex items-center justify-between text-sm text-brand-charcoal">
              <span>Subtotal</span>
              <span className="font-heading text-base font-bold text-brand-chocolate">
                {formatINR(summary.subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-brand-taupe">
              Taxes, coupons, and delivery fees are calculated at checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-brand-border bg-white px-4 py-2.5 text-sm font-semibold text-brand-chocolate transition hover:bg-brand-paleBlush"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-pinkDeep px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-pink"
              >
                Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
