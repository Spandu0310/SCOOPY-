import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, IceCreamCone, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { CategoryCard } from '../../components/products/CategoryCard';
import { ProductGrid } from '../../components/products/ProductGrid';
import { ReviewCard } from '../../components/products/ReviewCard';
import { useStoreConfig } from '../../context/StoreConfigContext';
import {
  listActiveCategories,
  listApprovedReviews,
  listProducts,
} from '../../services/storefront/catalogueService';
import { listActiveBanners, listActivePromotions } from '../../services/storefront/storeService';

export function HomePage() {
  const { business, shipping } = useStoreConfig();

  const [heroBanner, setHeroBanner] = useState(null);
  const [promoBanner, setPromoBanner] = useState(null);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [bannersRes, catsRes, prodRes, promoRes, revRes] = await Promise.allSettled([
          listActiveBanners(),
          listActiveCategories(),
          listProducts({ featuredOnly: true, pageSize: 8 }),
          listActivePromotions(),
          listApprovedReviews(null, 6),
        ]);

        if (!active) return;

        if (bannersRes.status === 'fulfilled') {
          const allBanners = bannersRes.value || [];
          setHeroBanner(allBanners.find((b) => b.placement === 'hero') || null);
          setPromoBanner(allBanners.find((b) => b.placement === 'promo_strip') || null);
        }
        if (catsRes.status === 'fulfilled') {
          setCategories(catsRes.value.mainCategories || []);
        }
        if (prodRes.status === 'fulfilled') {
          let items = prodRes.value.items || [];
          if (items.length === 0) {
            const fallback = await listProducts({ pageSize: 8 });
            items = fallback.items || [];
          }
          setFeaturedProducts(items);
        }
        if (promoRes.status === 'fulfilled') {
          setPromotions(promoRes.value || []);
        }
        if (revRes.status === 'fulfilled') {
          setReviews(revRes.value || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-16">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-paleBlush via-brand-cream to-brand-peach">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-semibold text-brand-pinkDeep shadow-card">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {business.tagline}
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight text-brand-chocolate sm:text-5xl">
              {heroBanner?.title || `Handcrafted Ice Creams & Desserts by ${business.business_name}`}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-charcoal">
              {heroBanner?.description ||
                heroBanner?.subtitle ||
                business.store_description ||
                'Explore scoops, celebration cakes, sundaes, thick shakes, and warm waffles crafted fresh in Karnataka.'}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to={heroBanner?.link_url || '/shop'}
                className="inline-flex items-center gap-2 rounded-full bg-brand-pinkDeep px-6 py-3 text-sm font-semibold text-white shadow-elevated transition hover:bg-brand-pink"
              >
                Explore Menu
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/offers"
                className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-6 py-3 text-sm font-semibold text-brand-chocolate transition hover:border-brand-pinkDeep hover:text-brand-pinkDeep"
              >
                View Offers
              </Link>
            </div>
          </div>

          <div className="relative">
            {heroBanner?.image_url ? (
              <div className="overflow-hidden rounded-3xl border border-white/70 bg-white shadow-elevated">
                <img
                  src={heroBanner.image_url}
                  alt={heroBanner.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl bg-white p-6 shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
                    <IceCreamCone className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 font-heading text-base font-bold text-brand-chocolate">
                    Scoops &amp; Sundaes
                  </h2>
                  <p className="mt-1 text-xs text-brand-taupe">
                    Customize toppings, sauces, and extra scoops to your craving.
                  </p>
                </div>
                <div className="mt-6 rounded-3xl bg-white p-6 shadow-card">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-peach text-brand-chocolate">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 font-heading text-base font-bold text-brand-chocolate">
                    Celebration Cakes
                  </h2>
                  <p className="mt-1 text-xs text-brand-taupe">
                    Add custom cake decorations and personal birthday inscriptions.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Store Highlights */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3.5 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-paleBlush text-brand-pinkDeep">
              <IceCreamCone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-brand-chocolate">
                Customisable Treats
              </h3>
              <p className="mt-1 text-xs text-brand-taupe">
                Pick flavours, pack sizes, toppings, sauces, and custom messages.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-green/20 text-brand-greenDark">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-brand-chocolate">
                {shipping?.is_delivery_enabled ? 'Chilled Local Delivery' : 'Store Fulfillment'}
              </h3>
              <p className="mt-1 text-xs text-brand-taupe">
                {shipping?.coverage_area
                  ? `Serving ${shipping.coverage_area}.`
                  : shipping?.delivery_notes || 'Delivery and pickup availability configured by store.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-peach text-brand-chocolate">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-brand-chocolate">
                Transparent GST Pricing
              </h3>
              <p className="mt-1 text-xs text-brand-taupe">
                Clear INR pricing with live stock checks and instant order tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Categories Grid */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-brand-chocolate">
                Browse by Category
              </h2>
              <p className="mt-1 text-sm text-brand-taupe">
                Pick your favourite dessert style
              </p>
            </div>
            <Link
              to="/shop"
              className="text-sm font-semibold text-brand-pinkDeep hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Popular / Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-chocolate">
              Popular Treats
            </h2>
            <p className="mt-1 text-sm text-brand-taupe">
              Scoops, sundaes, cakes, and combos ready to order
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-brand-pinkDeep hover:underline"
          >
            Shop all →
          </Link>
        </div>

        <div className="mt-6">
          <ProductGrid
            products={featuredProducts}
            loading={loading}
            emptyMessage="Our dessert menu is being updated. Check back soon!"
          />
        </div>
      </section>

      {/* 5. Promo Strip / Active Promotions */}
      {(promoBanner || promotions.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-brand-pinkDeep to-brand-pink p-8 text-white shadow-elevated sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                  {promotions[0]?.badge_text || 'Special Offer'}
                </span>
                <h2 className="mt-3 font-heading text-2xl font-bold sm:text-3xl">
                  {promoBanner?.title || promotions[0]?.title}
                </h2>
                <p className="mt-2 text-sm text-white/90">
                  {promoBanner?.description ||
                    promotions[0]?.description ||
                    promotions[0]?.discount_summary}
                </p>
              </div>
              <Link
                to="/offers"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-brand-pinkDeep transition hover:bg-brand-cream"
              >
                Explore Offers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 6. Approved Customer Reviews (only renders when real approved reviews exist) */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-heading text-2xl font-bold text-brand-chocolate">
            Customer Reviews
          </h2>
          <p className="mt-1 text-sm text-brand-taupe">
            Verified feedback from Scoopy Bliss customers
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <ReviewCard key={rev.id} review={rev} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
