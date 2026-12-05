import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Star, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ACCOUNT_NAV = [
  { to: '/account', label: 'Overview & Profile', icon: User, end: true },
  { to: '/account/orders', label: 'My Orders', icon: Package },
  { to: '/account/addresses', label: 'Saved Addresses', icon: MapPin },
  { to: '/account/reviews', label: 'My Reviews', icon: Star },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
];

export function AccountLayout() {
  const { profile, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out successfully.');
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-3xl border border-brand-border bg-white p-5 shadow-card">
          <div className="border-b border-brand-border pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-paleBlush font-heading text-lg font-bold text-brand-pinkDeep">
              {(profile?.full_name || user?.email || 'S')[0].toUpperCase()}
            </div>
            <h2 className="mt-3 font-heading text-base font-bold text-brand-chocolate">
              {profile?.full_name || 'Scoopy Bliss Customer'}
            </h2>
            <p className="truncate text-xs text-brand-taupe">{profile?.email || user?.email}</p>
          </div>

          <nav aria-label="Customer account navigation" className="mt-4 space-y-1">
            {ACCOUNT_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-brand-paleBlush font-semibold text-brand-pinkDeep'
                        : 'text-brand-charcoal hover:bg-brand-cream'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-brand-error transition hover:bg-[#FFF5F5]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </nav>
        </aside>

        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
