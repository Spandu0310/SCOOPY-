import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import logoImg from '../assets/scoopy-bliss-logo.png';
import { CartDrawer } from '../components/common/CartDrawer';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreConfigContext';
import { useWishlist } from '../context/WishlistContext';
import { listActiveCategories } from '../services/storefront/catalogueService';
import { listActiveBanners, subscribeNewsletter } from '../services/storefront/storeService';

export function StorefrontLayout() {
  const { business, shipping } = useStoreConfig();
  const { itemCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { isAuthenticated, profile } = useAuth();
  const navigate = useNavigate();

  const [mainCategories, setMainCategories] = useState([]);
  const [announcement, setAnnouncement] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  useEffect(() => {
    listActiveCategories()
      .then((res) => setMainCategories(res.mainCategories.slice(0, 6)))
      .catch(() => {});
    listActiveBanners('announcement')
      .then((res) => setAnnouncement(res[0] || null))
      .catch(() => {});
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setMobileMenuOpen(false);
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    setNewsletterMsg('');
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterMsg('Subscribed! Watch your inbox for Scoopy Bliss updates.');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg(err.message || 'Unable to subscribe.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-cream text-brand-chocolate">
      {/* Announcement Bar */}
      {(announcement || !business.is_open_for_orders || shipping?.free_delivery_threshold != null) && (
        <div className="bg-brand-chocolate px-4 py-2 text-center text-xs font-medium text-brand-cream">
          {!business.is_open_for_orders ? (
            <span>
              Storefront preview mode — online ordering is currently paused by {business.business_name}.
            </span>
          ) : announcement ? (
            <span>
              {announcement.title}
              {announcement.subtitle ? ` — ${announcement.subtitle}` : ''}
            </span>
          ) : (
            <span>
              {business.tagline}
              {shipping?.free_delivery_threshold != null && shipping?.is_delivery_enabled
                ? ` • Free delivery above ₹${Number(shipping.free_delivery_threshold).toFixed(0)}`
                : ''}
            </span>
          )}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-brand-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 text-brand-chocolate hover:bg-brand-paleBlush lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src={business.logo_url || logoImg}
                alt={`${business.business_name} Logo`}
                className="h-10 w-auto object-contain"
              />
              <div className="hidden sm:block">
                <span className="block font-heading text-base font-bold leading-tight text-brand-chocolate">
                  {business.business_name}
                </span>
                <span className="block text-[11px] text-brand-taupe">{business.tagline}</span>
              </div>
            </Link>
          </div>

          {/* Search bar (Desktop) */}
          <form onSubmit={handleSearchSubmit} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search ice creams, sundaes, cakes, waffles..."
                className="w-full rounded-full border border-brand-border bg-brand-cream/70 py-2 pl-10 pr-4 text-sm text-brand-chocolate placeholder:text-brand-taupe/70 focus:border-brand-pinkDeep focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/track-order"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-brand-charcoal hover:bg-brand-paleBlush hover:text-brand-pinkDeep sm:inline-flex"
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              <span>Track Order</span>
            </Link>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount})`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-white text-brand-chocolate hover:border-brand-pinkDeep hover:text-brand-pinkDeep"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand-pinkDeep px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-white px-3 py-2 text-xs font-semibold text-brand-chocolate hover:border-brand-pinkDeep hover:text-brand-pinkDeep"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isAuthenticated ? profile?.full_name?.split(' ')[0] || 'Account' : 'Sign In'}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open cart (${itemCount} items)`}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-brand-pinkDeep px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-pink"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Cart</span>
              {itemCount > 0 && (
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-brand-pinkDeep">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Navigation Bar */}
        <nav
          aria-label="Storefront categories"
          className="hidden border-t border-brand-border/70 bg-white lg:block"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-6 py-2.5 text-xs font-semibold">
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                isActive ? 'text-brand-pinkDeep' : 'text-brand-charcoal hover:text-brand-pinkDeep'
              }
            >
              All Treats
            </NavLink>
            {mainCategories.map((cat) => (
              <NavLink
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={({ isActive }) =>
                  `whitespace-nowrap ${
                    isActive ? 'text-brand-pinkDeep' : 'text-brand-charcoal hover:text-brand-pinkDeep'
                  }`
                }
              >
                {cat.name}
              </NavLink>
            ))}
            <NavLink
              to="/offers"
              className={({ isActive }) =>
                `whitespace-nowrap ${
                  isActive ? 'text-brand-pinkDeep' : 'text-brand-pinkDeep/90 hover:text-brand-pinkDeep'
                }`
              }
            >
              Offers &amp; Combos
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `whitespace-nowrap ${
                  isActive ? 'text-brand-pinkDeep' : 'text-brand-charcoal hover:text-brand-pinkDeep'
                }`
              }
            >
              About
            </NavLink>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-chocolate/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 flex-col bg-white p-5 shadow-elevated">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <span className="font-heading text-base font-bold text-brand-chocolate">
                {business.business_name}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1 text-brand-taupe"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="mt-4">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search desserts..."
                className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </form>

            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto text-sm font-medium">
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 hover:bg-brand-paleBlush"
              >
                All Treats
              </Link>
              {mainCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 hover:bg-brand-paleBlush"
                >
                  {cat.name}
                </Link>
              ))}
              <Link
                to="/offers"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-brand-pinkDeep hover:bg-brand-paleBlush"
              >
                Offers &amp; Combos
              </Link>
              <Link
                to="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 hover:bg-brand-paleBlush"
              >
                Track Order
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 hover:bg-brand-paleBlush"
              >
                About Us
              </Link>
            </nav>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-brand-border bg-brand-chocolate text-brand-cream">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <h3 className="font-heading text-lg font-bold text-white">{business.business_name}</h3>
            <p className="mt-1 text-xs font-medium text-brand-lightPink">{business.tagline}</p>
            <p className="mt-3 text-xs leading-relaxed text-brand-cream/80">
              {business.store_description ||
                'Single-brand online ice cream and dessert store in Karnataka, India.'}
            </p>
            {(business.operating_city || business.operating_state) && (
              <p className="mt-2 text-xs text-brand-cream/70">
                {[business.operating_city, business.operating_state, business.operating_country]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            )}
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-white">Shop</h4>
            <ul className="mt-3 space-y-2 text-xs text-brand-cream/80">
              <li><Link to="/shop" className="hover:text-white">All Desserts</Link></li>
              <li><Link to="/offers" className="hover:text-white">Offers &amp; Combos</Link></li>
              <li><Link to="/wishlist" className="hover:text-white">Wishlist</Link></li>
              <li><Link to="/track-order" className="hover:text-white">Track Order</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-white">Customer Care</h4>
            <ul className="mt-3 space-y-2 text-xs text-brand-cream/80">
              <li><Link to="/about" className="hover:text-white">About Scoopy Bliss</Link></li>
              <li><Link to="/delivery-info" className="hover:text-white">Delivery Information</Link></li>
              <li><Link to="/faqs" className="hover:text-white">FAQs</Link></li>
              <li><Link to="/returns" className="hover:text-white">Refund &amp; Cancellation</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-white">Store Details</h4>
            <div className="mt-3 space-y-1.5 text-xs text-brand-cream/80">
              {business.contact_email && <p>Email: {business.contact_email}</p>}
              {business.contact_phone && <p>Phone: {business.contact_phone}</p>}
              {business.support_hours && <p>Hours: {business.support_hours}</p>}
              {business.gstin && <p>GSTIN: {business.gstin}</p>}
              {!business.contact_email && !business.contact_phone && (
                <p className="text-brand-cream/60">
                  Store contact details are managed in Admin Settings.
                </p>
              )}
            </div>

            {business.newsletter_enabled && (
              <form onSubmit={handleNewsletterSubmit} className="mt-4 space-y-2">
                <label htmlFor="footer-newsletter" className="block text-xs font-semibold text-white">
                  Get sweet updates
                </label>
                <div className="flex gap-2">
                  <input
                    id="footer-newsletter"
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-pinkDeep px-3 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
                  >
                    Join
                  </button>
                </div>
                {newsletterMsg && <p className="text-[11px] text-brand-lightPink">{newsletterMsg}</p>}
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-center text-[11px] text-brand-cream/70">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2">
            <span>© {new Date().getFullYear()} {business.business_name}. All rights reserved.</span>
            <div className="flex gap-4">
              <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-white">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
