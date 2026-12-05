import { CheckCircle2 } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { RatingStars } from '../common/RatingStars';

export function ReviewCard({ review }) {
  return (
    <article className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RatingStars rating={review.rating} size="sm" showValue />
        {review.is_verified_purchase && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-green/20 px-2.5 py-0.5 text-[11px] font-semibold text-brand-greenDark">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Verified Purchase
          </span>
        )}
      </div>

      {review.title && (
        <h4 className="mt-2.5 font-heading text-sm font-semibold text-brand-chocolate">
          {review.title}
        </h4>
      )}

      {review.comment && (
        <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal">{review.comment}</p>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-brand-taupe">
        <span>{review.products?.name || 'Scoopy Bliss Treat'}</span>
        <span>{formatDate(review.created_at)}</span>
      </div>
    </article>
  );
}
