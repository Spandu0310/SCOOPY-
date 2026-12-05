import { Heart } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';

export function WishlistButton({ productId, productName = 'item', className = '' }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(productId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(productId, productName);
      }}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      aria-pressed={saved}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
        saved
          ? 'border-brand-pinkDeep bg-brand-paleBlush text-brand-pinkDeep'
          : 'border-brand-border bg-white/95 text-brand-taupe hover:border-brand-pinkDeep hover:text-brand-pinkDeep'
      } ${className}`}
    >
      <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
    </button>
  );
}
