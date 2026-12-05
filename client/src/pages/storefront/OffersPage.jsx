import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Tag } from 'lucide-react';
import { LoadingState } from '../../components/ui/StateViews';
import { listActivePromotions } from '../../services/storefront/storeService';
import { formatDate } from '../../utils/formatters';

export function OffersPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listActivePromotions()
      .then(setPromotions)
      .catch(() => setPromotions([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-r from-brand-paleBlush to-brand-peach p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-pinkDeep">
          <Tag className="h-3.5 w-3.5" />
          Store Promotions
        </span>
        <h1 className="mt-3 font-heading text-3xl font-bold text-brand-chocolate">
          Offers &amp; Dessert Combos
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-charcoal">
          Check out active Scoopy Bliss promotions. Have a coupon code? Apply it directly in your cart or at checkout.
        </p>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading active offers..." />
        ) : promotions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-brand-pinkDeep" />
            <p className="mt-3 font-heading text-base font-semibold text-brand-chocolate">
              No active promotions right now
            </p>
            <p className="mt-1 text-sm text-brand-taupe">
              Explore our full dessert menu for freshly made treats.
            </p>
            <Link
              to="/shop"
              className="mt-5 inline-block rounded-full bg-brand-pinkDeep px-6 py-2.5 text-sm font-semibold text-white"
            >
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.map((promo) => (
              <article
                key={promo.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card"
              >
                {promo.image_url && (
                  <img
                    src={promo.image_url}
                    alt={promo.title}
                    className="aspect-[16/9] w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-brand-paleBlush px-2.5 py-0.5 text-[11px] font-semibold uppercase text-brand-pinkDeep">
                      {promo.badge_text || promo.promotion_type.replace('_', ' ')}
                    </span>
                    {promo.expires_at && (
                      <span className="text-[11px] text-brand-taupe">
                        Valid till {formatDate(promo.expires_at)}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 font-heading text-lg font-bold text-brand-chocolate">
                    {promo.title}
                  </h2>
                  {promo.discount_summary && (
                    <p className="mt-1 text-sm font-semibold text-brand-pinkDeep">
                      {promo.discount_summary}
                    </p>
                  )}
                  {promo.description && (
                    <p className="mt-2 text-sm text-brand-charcoal">{promo.description}</p>
                  )}
                  <Link
                    to="/shop"
                    className="mt-auto inline-flex items-center justify-center rounded-xl bg-brand-chocolate px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-pinkDeep"
                  >
                    Shop Treats
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
