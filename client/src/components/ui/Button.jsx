import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-brand-pinkDeep text-white hover:bg-brand-pink shadow-sm',
  secondary: 'bg-white text-brand-chocolate border border-brand-border hover:bg-brand-paleBlush',
  soft: 'bg-brand-lightPink text-brand-chocolate hover:bg-brand-peach',
  danger: 'bg-brand-error text-white hover:opacity-90',
  ghost: 'text-brand-chocolate hover:bg-brand-paleBlush',
};

const SIZES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[42px] px-4 py-2 text-sm',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
