import { Star } from 'lucide-react';

export function RatingStars({ rating = 0, size = 'sm', showValue = false }) {
  const rounded = Math.round(Number(rating || 0) * 2) / 2;
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconCls} ${
            star <= rounded ? 'fill-[#F4B400] text-[#F4B400]' : 'text-brand-border'
          }`}
          aria-hidden="true"
        />
      ))}
      {showValue && (
        <span className="ml-1 text-xs font-semibold text-brand-chocolate">
          {Number(rating || 0).toFixed(1)}
        </span>
      )}
    </div>
  );
}
