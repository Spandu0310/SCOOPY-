import { RotateCcw } from 'lucide-react';

export function ProductFilters({
  mainCategories = [],
  subcategories = [],
  flavours = [],
  sizes = [],
  filters,
  onChange,
  onReset,
}) {
  const activeSubcategories = filters.categoryId
    ? subcategories.filter((s) => s.parent_id === filters.categoryId)
    : [];

  return (
    <aside className="space-y-5 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
      <div className="flex items-center justify-between border-b border-brand-border pb-3">
        <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-brand-chocolate">
          Filters
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-pinkDeep hover:underline"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div>
        <label htmlFor="filter-category" className="mb-1.5 block text-xs font-semibold text-brand-chocolate">
          Category
        </label>
        <select
          id="filter-category"
          value={filters.categoryId}
          onChange={(e) => onChange({ categoryId: e.target.value, subcategoryId: '' })}
          className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
        >
          <option value="">All Categories</option>
          {mainCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {activeSubcategories.length > 0 && (
        <div>
          <label htmlFor="filter-subcategory" className="mb-1.5 block text-xs font-semibold text-brand-chocolate">
            Subcategory
          </label>
          <select
            id="filter-subcategory"
            value={filters.subcategoryId}
            onChange={(e) => onChange({ subcategoryId: e.target.value })}
            className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          >
            <option value="">All Subcategories</option>
            {activeSubcategories.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {flavours.length > 0 && (
        <div>
          <label htmlFor="filter-flavour" className="mb-1.5 block text-xs font-semibold text-brand-chocolate">
            Flavour
          </label>
          <select
            id="filter-flavour"
            value={filters.flavourId}
            onChange={(e) => onChange({ flavourId: e.target.value })}
            className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          >
            <option value="">All Flavours</option>
            {flavours.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {sizes.length > 0 && (
        <div>
          <label htmlFor="filter-size" className="mb-1.5 block text-xs font-semibold text-brand-chocolate">
            Size / Pack
          </label>
          <select
            id="filter-size"
            value={filters.sizeId}
            onChange={(e) => onChange({ sizeId: e.target.value })}
            className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          >
            <option value="">All Sizes</option>
            {sizes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-brand-chocolate">
          Price Range (₹)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-brand-chocolate">
        <input
          type="checkbox"
          checked={filters.inStockOnly}
          onChange={(e) => onChange({ inStockOnly: e.target.checked })}
          className="h-4 w-4 rounded border-brand-border text-brand-pinkDeep focus:ring-brand-pinkDeep"
        />
        <span>In Stock Only</span>
      </label>
    </aside>
  );
}
