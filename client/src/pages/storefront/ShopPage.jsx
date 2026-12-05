import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductFilters } from '../../components/products/ProductFilters';
import { ProductGrid } from '../../components/products/ProductGrid';
import {
  listActiveCategories,
  listActiveFlavoursAndSizes,
  listProducts,
} from '../../services/storefront/catalogueService';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [mainCategories, setMainCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [flavours, setFlavours] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [productsData, setProductsData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    categoryId: searchParams.get('category') || '',
    subcategoryId: searchParams.get('subcategory') || '',
    flavourId: '',
    sizeId: '',
    minPrice: '',
    maxPrice: '',
    inStockOnly: false,
    sortBy: 'featured',
    page: 1,
  });

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setFilters((prev) => (prev.search === q ? prev : { ...prev, search: q, page: 1 }));
  }, [searchParams]);

  useEffect(() => {
    Promise.allSettled([listActiveCategories(), listActiveFlavoursAndSizes()]).then(
      ([catRes, fsRes]) => {
        if (catRes.status === 'fulfilled') {
          setMainCategories(catRes.value.mainCategories || []);
          setSubcategories(catRes.value.subcategories || []);
        }
        if (fsRes.status === 'fulfilled') {
          setFlavours(fsRes.value.flavours || []);
          setSizes(fsRes.value.sizes || []);
        }
      }
    );
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listProducts({
        ...filters,
        pageSize: 12,
      });
      setProductsData(res);
    } catch {
      setProductsData({ items: [], total: 0, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch, page: patch.page ?? 1 };
      if (patch.categoryId !== undefined && patch.categoryId !== prev.categoryId) {
        next.subcategoryId = '';
        next.flavourId = '';
        next.sizeId = '';
      }
      return next;
    });
  };

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      search: '',
      categoryId: '',
      subcategoryId: '',
      flavourId: '',
      sizeId: '',
      minPrice: '',
      maxPrice: '',
      inStockOnly: false,
      sortBy: 'featured',
      page: 1,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-brand-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold text-brand-chocolate">
            Scoopy Bliss Menu
          </h1>
          <p className="mt-1 text-sm text-brand-taupe">
            {loading ? 'Loading treats...' : `${productsData.total} delicious treats available`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
              placeholder="Search treats..."
              className="w-full rounded-xl border border-brand-border bg-white py-2 pl-9 pr-3 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
            />
          </div>

          <select
            aria-label="Sort products"
            value={filters.sortBy}
            onChange={(e) => updateFilters({ sortBy: e.target.value })}
            className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm font-semibold text-brand-chocolate lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <div className="hidden lg:block">
          <ProductFilters
            mainCategories={mainCategories}
            subcategories={subcategories}
            flavours={flavours}
            sizes={sizes}
            filters={filters}
            onChange={updateFilters}
            onReset={resetFilters}
          />
        </div>

        <div>
          <ProductGrid products={productsData.items} loading={loading} />

          {productsData.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: productsData.totalPages }).map((_, idx) => {
                const pageNum = idx + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => updateFilters({ page: pageNum })}
                    className={`h-9 w-9 rounded-xl text-sm font-semibold transition ${
                      filters.page === pageNum
                        ? 'bg-brand-pinkDeep text-white'
                        : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-chocolate/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 overflow-y-auto bg-brand-cream p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-heading text-base font-bold text-brand-chocolate">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-brand-taupe"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ProductFilters
              mainCategories={mainCategories}
              subcategories={subcategories}
              flavours={flavours}
              sizes={sizes}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </div>
        </div>
      )}
    </div>
  );
}
