import { IceCreamCone } from 'lucide-react';
import { ProductCard } from './ProductCard';

export function ProductGrid({ products = [], loading = false, emptyMessage = 'No treats match your selection.' }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-80 animate-pulse rounded-2xl border border-brand-border bg-white p-4"
          >
            <div className="h-40 rounded-xl bg-brand-paleBlush/70" />
            <div className="mt-4 h-4 w-2/3 rounded bg-brand-paleBlush/70" />
            <div className="mt-2 h-3 w-full rounded bg-brand-paleBlush/50" />
            <div className="mt-6 h-9 w-full rounded-xl bg-brand-paleBlush/70" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-brand-border bg-white px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
          <IceCreamCone className="h-6 w-6" />
        </div>
        <p className="mt-3 font-heading text-base font-semibold text-brand-chocolate">
          {emptyMessage}
        </p>
        <p className="mt-1 text-sm text-brand-taupe">
          Try clearing filters or exploring another dessert category.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
