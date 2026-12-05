import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ChevronRight, ShoppingBag } from 'lucide-react';
import { PriceDisplay } from '../../components/common/PriceDisplay';
import { QuantitySelector } from '../../components/common/QuantitySelector';
import { WishlistButton } from '../../components/common/WishlistButton';
import { CustomizationSelector } from '../../components/products/CustomizationSelector';
import { ProductGallery } from '../../components/products/ProductGallery';
import { ProductGrid } from '../../components/products/ProductGrid';
import { ReviewCard } from '../../components/products/ReviewCard';
import { VariantSelector } from '../../components/products/VariantSelector';
import { LoadingState } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStoreConfig } from '../../context/StoreConfigContext';
import { useToast } from '../../context/ToastContext';
import { submitProductReview } from '../../services/storefront/accountService';
import {
  getProductBySlug,
  listApprovedReviews,
  listProducts,
} from '../../services/storefront/catalogueService';
import { formatINR } from '../../utils/formatters';
import { getProductAvailability } from '../../utils/availability';
import {
  getCustomizationUnitTotal,
  getEffectiveUnitPrice,
  getOriginalUnitPrice,
} from '../../utils/pricing';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart } = useCart();
  const { defaultTaxRule } = useStoreConfig();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [customizationMap, setCustomizationMap] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCustomizationMap({});
    setValidationErrors({});
    setQuantity(1);

    (async () => {
      try {
        const prod = await getProductBySlug(slug);
        if (!active) return;
        setProduct(prod);
        setSelectedVariant(prod?.product_variants?.[0] || null);

        if (prod) {
          const [relRes, revRes] = await Promise.allSettled([
            listProducts({ categoryId: prod.category_id, pageSize: 5 }),
            listApprovedReviews(prod.id, 10),
          ]);
          if (active && relRes.status === 'fulfilled') {
            setRelated((relRes.value.items || []).filter((r) => r.id !== prod.id).slice(0, 4));
          }
          if (active && revRes.status === 'fulfilled') {
            setReviews(revRes.value || []);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [slug]);

  const flatCustomizations = useMemo(
    () => Object.values(customizationMap).flat(),
    [customizationMap]
  );

  const galleryImages = useMemo(() => {
    const baseImages = product?.product_images || [];
    if (selectedVariant?.image_url) {
      const exists = baseImages.some((img) => img.image_url === selectedVariant.image_url);
      if (!exists) {
        return [
          {
            id: `variant-${selectedVariant.id}`,
            image_url: selectedVariant.image_url,
            alt_text: `${product.name} - ${selectedVariant.variant_label}`,
          },
          ...baseImages,
        ];
      }
    }
    return baseImages;
  }, [product, selectedVariant]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <LoadingState message="Loading treat details..." />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Product Not Found</h1>
        <p className="mt-2 text-sm text-brand-taupe">
          This treat may be currently unavailable or moved.
        </p>
        <Link
          to="/shop"
          className="mt-5 inline-block rounded-full bg-brand-pinkDeep px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back to Menu
        </Link>
      </div>
    );
  }

  const availability = getProductAvailability(product, selectedVariant);
  const maxQty = Math.max(1, availability.maxQuantity || 1);

  const sellingPrice = getEffectiveUnitPrice(product, selectedVariant);
  const originalPrice = getOriginalUnitPrice(product, selectedVariant);
  const customizationUnit = getCustomizationUnitTotal(flatCustomizations);
  const totalPreview = (sellingPrice + customizationUnit) * quantity;

  const activeTaxRule = product.tax_rules || defaultTaxRule;
  const gstRate = activeTaxRule
    ? Number(activeTaxRule.cgst_rate || 0) +
      Number(activeTaxRule.sgst_rate || 0) +
      Number(activeTaxRule.igst_rate || 0)
    : 0;

  const handleAddToCart = () => {
    const errors = {};
    for (const group of product.customizationGroups || []) {
      const count = (customizationMap[group.id] || []).length;
      if (group.is_required && count === 0) {
        errors[group.id] = `Please select ${group.name}.`;
      } else if (group.min_selections > 0 && count > 0 && count < group.min_selections) {
        errors[group.id] = `Please select at least ${group.min_selections} option(s).`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast.error('Please complete the required customization options.');
      return;
    }

    setValidationErrors({});
    addToCart({
      product,
      variant: selectedVariant,
      customizations: flatCustomizations,
      quantity,
      openDrawer: true,
    });
    toast.success(`Added ${product.name} to cart.`);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    try {
      await submitProductReview({
        productId: product.id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success('Thank you! Your review has been submitted for approval.');
      setReviewTitle('');
      setReviewComment('');
    } catch (err) {
      toast.error(err.message || 'Unable to submit review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-brand-taupe">
        <Link to="/" className="hover:text-brand-pinkDeep">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {product.categories && (
          <>
            <Link to={`/category/${product.categories.slug}`} className="hover:text-brand-pinkDeep">
              {product.categories.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="font-semibold text-brand-chocolate">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <ProductGallery images={galleryImages} productName={product.name} />

        <div className="space-y-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-pinkDeep">
                  {product.categories?.name}
                  {product.subcategories?.name ? ` • ${product.subcategories.name}` : ''}
                </p>
                <h1 className="mt-1 font-heading text-3xl font-bold text-brand-chocolate">
                  {product.name}
                </h1>
              </div>
              <WishlistButton productId={product.id} productName={product.name} />
            </div>

            <div className="mt-4">
              <PriceDisplay sellingPrice={sellingPrice} originalPrice={originalPrice} size="lg" />
              {gstRate > 0 && (
                <p className="mt-1 text-xs text-brand-taupe">
                  {activeTaxRule.is_tax_inclusive
                    ? `Inclusive of ${gstRate}% GST`
                    : `+ ${gstRate}% GST calculated at checkout`}
                </p>
              )}
            </div>

            {(product.short_description || product.description) && (
              <p className="mt-4 text-sm leading-relaxed text-brand-charcoal">
                {product.description || product.short_description}
              </p>
            )}
          </div>

          <VariantSelector
            variants={product.product_variants}
            selectedVariantId={selectedVariant?.id}
            onSelect={(v) => setSelectedVariant(v)}
          />

          <CustomizationSelector
            groups={product.customizationGroups}
            selections={customizationMap}
            validationErrors={validationErrors}
            onChange={(groupId, list) => {
              setCustomizationMap((prev) => ({ ...prev, [groupId]: list }));
              setValidationErrors((prev) => ({ ...prev, [groupId]: undefined }));
            }}
          />

          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="block text-xs font-semibold text-brand-taupe">Quantity</span>
                <div className="mt-1.5">
                  <QuantitySelector
                    value={quantity}
                    max={maxQty}
                    disabled={!availability.canPurchase}
                    onChange={setQuantity}
                  />
                </div>
              </div>

              <div className="text-right">
                <span className="block text-xs text-brand-taupe">
                  {availability.label}
                </span>
                <span className="font-heading text-xl font-bold text-brand-chocolate">
                  {formatINR(totalPreview)}
                </span>
              </div>
            </div>

            {!availability.canPurchase ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#FFF5F5] px-4 py-3 text-sm font-semibold text-[#8D1E24]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {availability.label}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-pinkDeep px-6 py-3.5 text-sm font-semibold text-white shadow-card transition hover:bg-brand-pink"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Add to Cart — {formatINR(totalPreview)}
              </button>
            )}
          </div>

          {(product.ingredients || product.allergens) && (
            <div className="grid gap-3 rounded-2xl border border-brand-border bg-white p-5 text-xs text-brand-charcoal sm:grid-cols-2">
              {product.ingredients && (
                <div>
                  <h3 className="font-heading font-bold text-brand-chocolate">Ingredients</h3>
                  <p className="mt-1 leading-relaxed">{product.ingredients}</p>
                </div>
              )}
              {product.allergens && (
                <div>
                  <h3 className="font-heading font-bold text-brand-chocolate">Allergen Info</h3>
                  <p className="mt-1 leading-relaxed">{product.allergens}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-14 border-t border-brand-border pt-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-chocolate">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-brand-taupe">
                No approved reviews yet for this treat.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {reviews.map((rev) => (
                  <ReviewCard key={rev.id} review={rev} />
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h3 className="font-heading text-lg font-bold text-brand-chocolate">
              Write a Review
            </h3>
            {!isAuthenticated ? (
              <p className="mt-2 text-sm text-brand-taupe">
                Please{' '}
                <Link to="/login" className="font-semibold text-brand-pinkDeep underline">
                  sign in
                </Link>{' '}
                to submit a review for this treat.
              </p>
            ) : (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="review-rating" className="mb-1 block text-xs font-semibold">
                    Rating
                  </label>
                  <select
                    id="review-rating"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Star{r > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="review-title" className="mb-1 block text-xs font-semibold">
                    Title
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="e.g. Rich & creamy!"
                    className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="review-comment" className="mb-1 block text-xs font-semibold">
                    Comment
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience..."
                    className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full rounded-xl bg-brand-pinkDeep px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-14 border-t border-brand-border pt-10">
          <h2 className="font-heading text-2xl font-bold text-brand-chocolate">
            You May Also Like
          </h2>
          <div className="mt-6">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
