import { Link } from 'react-router-dom';
import { IceCreamCone } from 'lucide-react';

export function CategoryCard({ category }) {
  return (
    <Link
      to={`/category/${category.slug}`}
      className="group flex flex-col items-center rounded-2xl border border-brand-border bg-white p-4 text-center shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-pinkDeep/40 hover:shadow-elevated"
    >
      <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-brand-paleBlush transition group-hover:scale-105">
        {category.image_url ? (
          <img
            src={category.image_url}
            alt={category.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <IceCreamCone className="h-9 w-9 text-brand-pinkDeep" aria-hidden="true" />
        )}
      </div>
      <h3 className="mt-3 font-heading text-sm font-semibold text-brand-chocolate group-hover:text-brand-pinkDeep">
        {category.name}
      </h3>
      {category.description && (
        <p className="mt-1 line-clamp-2 text-xs text-brand-taupe">{category.description}</p>
      )}
    </Link>
  );
}
