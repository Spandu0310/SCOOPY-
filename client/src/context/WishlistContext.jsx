import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addWishlistProduct,
  listMyWishlistProducts,
  removeWishlistProduct,
} from '../services/storefront/accountService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WISHLIST_STORAGE_KEY = 'scoopy_bliss_wishlist_v1';
const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, isSupabaseConfigured } = useAuth();
  const toast = useToast();

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);

  const persistLocal = useCallback((ids) => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage error
    }
  }, []);

  // Sync & merge guest wishlist into Supabase on customer sign-in
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        let localIds = [];
        try {
          const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
          localIds = raw ? JSON.parse(raw) : [];
        } catch {
          localIds = [];
        }

        if (localIds.length > 0) {
          await Promise.allSettled(localIds.map((pid) => addWishlistProduct(pid)));
          persistLocal([]);
        }

        const rows = await listMyWishlistProducts();
        if (!cancelled) {
          setWishlistIds(rows.map((r) => r.product_id));
        }
      } catch {
        // Non-fatal if wishlist table is not yet deployed
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isSupabaseConfigured, persistLocal]);

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId, productName = 'item') => {
      const currentlyIn = wishlistIds.includes(productId);
      const nextIds = currentlyIn
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];

      setWishlistIds(nextIds);

      if (!isAuthenticated || !isSupabaseConfigured) {
        persistLocal(nextIds);
        toast.info(currentlyIn ? `Removed ${productName} from wishlist.` : `Saved ${productName} to wishlist.`);
        return;
      }

      try {
        if (currentlyIn) {
          await removeWishlistProduct(productId);
          toast.info(`Removed ${productName} from wishlist.`);
        } else {
          await addWishlistProduct(productId);
          toast.success(`Saved ${productName} to wishlist.`);
        }
      } catch (err) {
        // Revert optimistic update
        setWishlistIds(wishlistIds);
        toast.error(err.message || 'Could not update wishlist.');
      }
    },
    [wishlistIds, isAuthenticated, isSupabaseConfigured, persistLocal, toast]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        loading,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
