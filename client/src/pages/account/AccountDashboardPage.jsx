import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Package } from 'lucide-react';
import { LoadingState } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import {
  getMyCustomerProfile,
  listMyAddresses,
  listMyOrders,
  updateMyCustomerProfile,
} from '../../services/storefront/accountService';

export function AccountDashboardPage() {
  const { refreshProfile } = useAuth();
  const { wishlistCount } = useWishlist();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ordersCount, setOrdersCount] = useState(0);
  const [addressesCount, setAddressesCount] = useState(0);

  useEffect(() => {
    Promise.allSettled([getMyCustomerProfile(), listMyOrders(), listMyAddresses()])
      .then(([profRes, ordRes, addrRes]) => {
        if (profRes.status === 'fulfilled' && profRes.value) {
          setFullName(profRes.value.full_name || '');
          setPhone(profRes.value.phone || '');
          setEmail(profRes.value.email || '');
        }
        if (ordRes.status === 'fulfilled') setOrdersCount(ordRes.value.length);
        if (addrRes.status === 'fulfilled') setAddressesCount(addrRes.value.length);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyCustomerProfile({ full_name: fullName, phone });
      await refreshProfile();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading your dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/account/orders"
          className="rounded-2xl border border-brand-border bg-white p-5 shadow-card transition hover:border-brand-pinkDeep/50"
        >
          <Package className="h-6 w-6 text-brand-pinkDeep" />
          <p className="mt-3 font-heading text-2xl font-bold text-brand-chocolate">{ordersCount}</p>
          <p className="text-xs text-brand-taupe">Orders Placed</p>
        </Link>

        <Link
          to="/account/addresses"
          className="rounded-2xl border border-brand-border bg-white p-5 shadow-card transition hover:border-brand-pinkDeep/50"
        >
          <MapPin className="h-6 w-6 text-brand-pinkDeep" />
          <p className="mt-3 font-heading text-2xl font-bold text-brand-chocolate">
            {addressesCount}
          </p>
          <p className="text-xs text-brand-taupe">Saved Addresses</p>
        </Link>

        <Link
          to="/wishlist"
          className="rounded-2xl border border-brand-border bg-white p-5 shadow-card transition hover:border-brand-pinkDeep/50"
        >
          <Heart className="h-6 w-6 text-brand-pinkDeep" />
          <p className="mt-3 font-heading text-2xl font-bold text-brand-chocolate">
            {wishlistCount}
          </p>
          <p className="text-xs text-brand-taupe">Wishlist Items</p>
        </Link>
      </div>

      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-card">
        <h1 className="font-heading text-xl font-bold text-brand-chocolate">Profile Details</h1>
        <form onSubmit={handleSaveProfile} className="mt-4 grid max-w-xl gap-4">
          <div>
            <label htmlFor="acc-name" className="mb-1 block text-xs font-semibold">
              Full Name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="acc-email" className="mb-1 block text-xs font-semibold">
              Email
            </label>
            <input
              id="acc-email"
              type="email"
              disabled
              value={email}
              className="w-full rounded-xl border border-brand-border bg-brand-cream/60 px-3.5 py-2.5 text-sm text-brand-taupe"
            />
          </div>
          <div>
            <label htmlFor="acc-phone" className="mb-1 block text-xs font-semibold">
              Phone Number
            </label>
            <input
              id="acc-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-fit rounded-xl bg-brand-pinkDeep px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
