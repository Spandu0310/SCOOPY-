import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { RatingStars } from '../../components/common/RatingStars';
import { LoadingState } from '../../components/ui/StateViews';
import { listMyReviews } from '../../services/storefront/accountService';
import { formatDate } from '../../utils/formatters';

export function AccountReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMyReviews()
      .then(setReviews)
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your reviews..." />;

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold text-brand-chocolate">My Reviews</h1>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center">
          <Star className="mx-auto h-8 w-8 text-brand-pinkDeep" />
          <p className="mt-2 text-sm text-brand-taupe">
            You haven&apos;t submitted any product reviews yet.
          </p>
          <Link
            to="/shop"
            className="mt-4 inline-block rounded-full bg-brand-pinkDeep px-5 py-2 text-xs font-semibold text-white"
          >
            Browse Treats
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  to={`/product/${rev.products?.slug || ''}`}
                  className="font-heading text-sm font-bold text-brand-chocolate hover:text-brand-pinkDeep"
                >
                  {rev.products?.name || 'Product'}
                </Link>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    rev.is_approved
                      ? 'bg-brand-green/20 text-brand-greenDark'
                      : 'bg-brand-peach text-brand-chocolate'
                  }`}
                >
                  {rev.is_approved ? 'Published' : 'Pending Moderation'}
                </span>
              </div>
              <div className="mt-2">
                <RatingStars rating={rev.rating} size="sm" showValue />
              </div>
              {rev.title && <p className="mt-2 text-sm font-semibold">{rev.title}</p>}
              {rev.comment && <p className="mt-1 text-sm text-brand-charcoal">{rev.comment}</p>}
              <p className="mt-2 text-xs text-brand-taupe">{formatDate(rev.created_at)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
