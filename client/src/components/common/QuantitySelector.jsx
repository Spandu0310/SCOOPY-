import { Minus, Plus } from 'lucide-react';

export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  size = 'md',
}) {
  const btnCls =
    size === 'sm'
      ? 'flex h-7 w-7 items-center justify-center rounded-lg text-brand-chocolate transition hover:bg-brand-paleBlush disabled:opacity-40'
      : 'flex h-9 w-9 items-center justify-center rounded-lg text-brand-chocolate transition hover:bg-brand-paleBlush disabled:opacity-40';

  return (
    <div className="inline-flex items-center rounded-xl border border-brand-border bg-white p-0.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className={btnCls}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-[2rem] text-center text-sm font-semibold text-brand-chocolate">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className={btnCls}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
