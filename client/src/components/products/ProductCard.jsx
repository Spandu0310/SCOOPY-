import { Link } from 'react-router-dom';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { getProductAvailability } from '../../utils/availability';
import { getEffectiveUnitPrice, getOriginalUnitPrice } from '../../utils/pricing';
import { PriceDisplay } from '../common/PriceDisplay';
import { WishlistButton } from '../common/WishlistButton';

export function ProductCard({ product }) {
  const { addToCart } = useCart();
  const toast = useToast();

  const defaultVariant = product.product_variants?.[0] || null;
  const availability = getProductAvailability(product, defaultVariant);
  const sellingPrice = getEffectiveUnitPrice(product, defaultVariant);
  const originalPrice = getOriginalUnitPrice(product, defaultVariant);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!availability.canPurchase) return;
    addToCart({
      product,
      variant: defaultVariant,
      customizations: [],
      quantity: 1,
      openDrawer: true,
    });
    toast.success(`Added ${product.name} to cart.`);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-elevated">
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-brand-paleBlush">
        {product.primaryImage ? (
          <img
            src={product.primaryImage}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-paleBlush to-brand-peach text-brand-pinkDeep">
            <Sparkles className="h-8 w-8 opacity-80" aria-hidden="true" />
            <span className="mt-1.5 text-xs font-semibold">Scoopy Bliss</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_featured && (
            <span className="rounded-full bg-brand-chocolate/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Popular
            </span>
          )}
          {availability.status === 'out_of_stock' && (
            <span className="rounded-full bg-[#8D1E24] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          )}
          {availability.status === 'not_available' && (
            <span className="rounded-full bg-brand-taupe px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Not Available
            </span>
          )}
          {availability.status === 'unavailable' && (
            <span className="rounded-full bg-brand-charcoal px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Check Store
            </span>
          )}
          {availability.isLowStock && (
            <span className="rounded-full bg-brand-peach px-2.5 py-0.5 text-[11px] font-semibold text-brand-chocolate">
              {availability.label}
            </span>
          )}
        </div>

        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="absolute right-3 top-3 shadow-card"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-brand-taupe">
          <span>{product.categories?.name || 'Treat'}</span>
          {product.subcategories?.name && (
            <>
              <span aria-hidden="true">•</span>
              <span>{product.subcategories.name}</span>
            </>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1 line-clamp-2 font-heading text-base font-semibold text-brand-chocolate hover:text-brand-pinkDeep"
        >
          {product.name}
        </Link>

        {(product.short_description || product.description) && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-taupe">
            {product.short_description || product.description}
          </p>
        )}

        <div className="mt-auto pt-3">
          <PriceDisplay sellingPrice={sellingPrice} originalPrice={originalPrice} size="md" />

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={!availability.canPurchase}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-pinkDeep px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-pink disabled:cursor-not-allowed disabled:bg-brand-border disabled:text-brand-taupe"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              {availability.canPurchase ? 'Add to Cart' : availability.label}
            </button>
            <Link
              to={`/product/${product.slug}`}
              className="inline-flex items-center justify-center rounded-xl border border-brand-border px-3 py-2 text-xs font-semibold text-brand-chocolate transition hover:bg-brand-paleBlush"
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
