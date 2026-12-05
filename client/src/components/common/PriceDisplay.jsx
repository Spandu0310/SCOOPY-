import { formatINR } from '../../utils/formatters';
import { getDiscountPercent } from '../../utils/pricing';

export function PriceDisplay({
  sellingPrice,
  originalPrice = null,
  size = 'md',
  showDiscountBadge = true,
  className = '',
}) {
  const sell = Number(sellingPrice ?? 0);
  const orig = originalPrice != null ? Number(originalPrice) : null;
  const hasDiscount = orig != null && orig > sell;
  const pct = hasDiscount ? getDiscountPercent(orig, sell) : 0;

  const sizeMap = {
    sm: 'text-sm font-bold',
    md: 'text-base font-bold',
    lg: 'text-2xl font-bold',
  };

  return (
    <div className={`flex flex-wrap items-baseline gap-2 ${className}`}>
      <span className={`font-heading text-brand-chocolate ${sizeMap[size] || sizeMap.md}`}>
        {formatINR(sell)}
      </span>
      {hasDiscount && (
        <span className="text-xs text-brand-taupe line-through">{formatINR(orig)}</span>
      )}
      {hasDiscount && showDiscountBadge && pct > 0 && (
        <span className="rounded-full bg-brand-lightPink px-2 py-0.5 text-[11px] font-semibold text-brand-pinkDeep">
          {pct}% OFF
        </span>
      )}
    </div>
  );
}
