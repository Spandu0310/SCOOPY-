import { formatINR } from '../../utils/formatters';

export function VariantSelector({ variants = [], selectedVariantId, onSelect }) {
  if (!variants.length) return null;

  return (
    <div className="space-y-2.5">
      <h3 className="font-heading text-sm font-semibold text-brand-chocolate">
        Choose Flavour / Size
      </h3>
      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => {
          const isSelected = variant.id === selectedVariantId;
          const diff = Number(variant.price_difference || 0);
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onSelect(variant)}
              className={`rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition ${
                isSelected
                  ? 'border-brand-pinkDeep bg-brand-paleBlush font-semibold text-brand-pinkDeep shadow-card'
                  : 'border-brand-border bg-white text-brand-chocolate hover:border-brand-pinkDeep/50'
              }`}
            >
              <span>{variant.variant_label}</span>
              {diff !== 0 && (
                <span className="ml-1.5 text-[11px] opacity-80">
                  ({diff > 0 ? `+${formatINR(diff)}` : formatINR(diff)})
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
