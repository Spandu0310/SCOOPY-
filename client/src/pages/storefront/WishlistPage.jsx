import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ProductGrid } from '../../components/products/ProductGrid';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { supabase } from '../../lib/supabase';
import { listMyWishlistProducts } from '../../services/storefront/accountService';

export function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const { isAuthenticated } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        if (isAuthenticated) {
          const rows = await listMyWishlistProducts();
          if (active) {
            setProducts(
              rows.map((r) => {
                const imgs = [...(r.products.product_images || [])].sort(
                  (a, b) => Number(b.is_primary) - Number(a.is_primary)
                );
                return { ...r.products, primaryImage: imgs[0]?.image_url || null };
              })
            );
          }
        } else if (wishlistIds.length > 0 && supabase) {
          const { data } = await supabase
            .from('products')
            .select(`
              id, name, slug, short_description, mrp, base_price, sale_price,
              stock_quantity, min_stock_level, track_inventory, availability_status, is_active,
              categories:categories!products_category_id_fkey(id, name, slug),
              product_images(image_url, is_primary, display_order),
              product_variants(id, variant_label, price_difference, is_available, display_order, image_url)
            `)
            .in('id', wishlistIds)
            .eq('is_active', true);

          if (active) {
            setProducts(
              (data || []).map((p) => {
                const imgs = [...(p.product_images || [])].sort(
                  (a, b) => Number(b.is_primary) - Number(a.is_primary)
                );
                return { ...p, primaryImage: imgs[0]?.image_url || null };
              })
            );
          }
        } else if (active) {
          setProducts([]);
        }
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isAuthenticated, wishlistIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-border pb-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-brand-chocolate">My Wishlist</h1>
          <p className="mt-1 text-sm text-brand-taupe">
            {isAuthenticated
              ? 'Synced to your Scoopy Bliss account'
              : 'Saved on this device — sign in to sync across devices'}
          </p>
        </div>
        {!isAuthenticated && (
          <Link
            to="/login"
            className="rounded-full bg-brand-pinkDeep px-5 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
          >
            Sign In to Sync
          </Link>
        )}
      </div>

      <div className="mt-8">
        {!loading && products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center">
            <Heart className="mx-auto h-10 w-10 text-brand-pinkDeep" />
            <h2 className="mt-3 font-heading text-lg font-semibold text-brand-chocolate">
              No saved treats yet
            </h2>
            <p className="mt-1 text-sm text-brand-taupe">
              Tap the heart icon on any ice cream, cake, or sundae to save it here.
            </p>
            <Link
              to="/shop"
              className="mt-5 inline-block rounded-full bg-brand-pinkDeep px-6 py-2.5 text-sm font-semibold text-white"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <ProductGrid products={products} loading={loading} />
        )}
      </div>
    </div>
  );
}
