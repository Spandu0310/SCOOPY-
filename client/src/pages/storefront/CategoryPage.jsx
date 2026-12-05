import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ProductGrid } from '../../components/products/ProductGrid';
import { listActiveCategories, listProducts } from '../../services/storefront/catalogueService';

export function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedSubId, setSelectedSubId] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedSubId('');

    (async () => {
      try {
        const { all } = await listActiveCategories();
        const found = all.find((c) => c.slug === slug) || null;
        if (!active) return;
        setCategory(found);

        if (!found) {
          setProducts([]);
          setSubcategories([]);
          setLoading(false);
          return;
        }

        const isMain = !found.parent_id;
        const childSubs = isMain ? all.filter((c) => c.parent_id === found.id) : [];
        setSubcategories(childSubs);

        const res = await listProducts(
          isMain
            ? { categoryId: found.id, pageSize: 48 }
            : { subcategoryId: found.id, pageSize: 48 }
        );
        if (active) setProducts(res.items || []);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [slug]);

  const visibleProducts = selectedSubId
    ? products.filter((p) => p.subcategory_id === selectedSubId)
    : products;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-taupe">
        <Link to="/" className="hover:text-brand-pinkDeep">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/shop" className="hover:text-brand-pinkDeep">Menu</Link>
        {category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-brand-chocolate">{category.name}</span>
          </>
        )}
      </nav>

      <div className="mt-4 rounded-3xl bg-gradient-to-r from-brand-paleBlush to-brand-cream p-6 sm:p-8">
        <h1 className="font-heading text-3xl font-bold text-brand-chocolate">
          {category ? category.name : 'Category Not Found'}
        </h1>
        {category?.description && (
          <p className="mt-2 max-w-2xl text-sm text-brand-charcoal">{category.description}</p>
        )}

        {subcategories.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubId('')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedSubId === ''
                  ? 'bg-brand-pinkDeep text-white'
                  : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
              }`}
            >
              All {category.name}
            </button>
            {subcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubId(sub.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedSubId === sub.id
                    ? 'bg-brand-pinkDeep text-white'
                    : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <ProductGrid
          products={visibleProducts}
          loading={loading}
          emptyMessage="No products found in this category yet."
        />
      </div>
    </div>
  );
}
