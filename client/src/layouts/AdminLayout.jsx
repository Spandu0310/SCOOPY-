import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FolderTree,
  IceCreamCone,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Percent,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
  Truck,
  UserCircle2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import logoImg from '../assets/scoopy-bliss-logo.png';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { listNotifications, markNotificationRead } from '../services/activityService';

const NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
      { to: '/admin/activity', label: 'Activity & Alerts', icon: ClipboardList },
    ],
  },
  {
    group: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/flavours-sizes', label: 'Flavours and Sizes', icon: Palette },
      { to: '/admin/customizations', label: 'Customizations', icon: SlidersHorizontal },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    group: 'Operations',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/admin/payments', label: 'Payments & Invoices', icon: CreditCard },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/suppliers', label: 'Suppliers', icon: Truck },
    ],
  },
  {
    group: 'Marketing',
    items: [
      { to: '/admin/offers', label: 'Offers and Coupons', icon: Tag },
      { to: '/admin/banners', label: 'Banners', icon: Image },
    ],
  },
  {
    group: 'Staff Management',
    items: [
      { to: '/admin/staff', label: 'Staff List', icon: UserCog, end: true },
      { to: '/admin/staff/new', label: 'Add New Staff', icon: UserCircle2 },
      { to: '/admin/staff/roles', label: 'Roles & Permissions', icon: SlidersHorizontal },
      { to: '/admin/staff/activity', label: 'Staff Activity Logs', icon: ClipboardList },
    ],
  },
  {
    group: 'Administration',
    items: [
      { to: '/admin/taxes', label: 'Tax & GST', icon: Percent },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function AdminLayout() {
  const { profile, user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    listNotifications({ unreadOnly: true, limit: 5 })
      .then((rows) => {
        if (active) setNotifications(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentNav =
    ALL_NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || ALL_NAV_ITEMS[0];

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('Signed out successfully.');
      navigate('/admin/login', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Sign out failed.');
    }
  };

  const renderNavLinks = (isCollapsed) => (
    <nav aria-label="Admin Navigation" className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map(({ group, items }) => (
        <div key={group}>
          {!isCollapsed && (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-brand-taupe">
              {group}
            </p>
          )}
          <div className="space-y-1">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                title={isCollapsed ? label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-pinkDeep text-white shadow-sm'
                      : 'text-brand-chocolate hover:bg-brand-lightPink/60'
                  } ${isCollapsed ? 'justify-center' : ''}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-brand-cream text-brand-chocolate">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-pinkDeep focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:border-r lg:border-brand-border lg:bg-white transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-brand-border px-4">
          <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'w-full justify-center' : ''}`}>
            <img
              src={logoImg}
              alt="Scoopy Bliss Logo"
              className="h-10 w-10 shrink-0 rounded-xl border border-brand-border bg-white object-contain p-0.5"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-bold text-brand-chocolate">Scoopy Bliss</p>
                <p className="truncate text-[11px] font-medium text-brand-pinkDeep">Admin Console</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-brand-taupe hover:bg-brand-paleBlush hover:text-brand-chocolate"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-brand-border py-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="rounded-lg p-1.5 text-brand-taupe hover:bg-brand-paleBlush hover:text-brand-chocolate"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderNavLinks(collapsed)}

        <div className="border-t border-brand-border p-3">
          {!collapsed ? (
            <div className="rounded-xl bg-brand-paleBlush/80 p-3 text-xs text-brand-charcoal">
              <div className="flex items-center gap-1.5 font-semibold text-brand-chocolate">
                <IceCreamCone className="h-4 w-4 text-brand-pinkDeep" aria-hidden="true" />
                <span>Phase 1 Admin</span>
              </div>
              <p className="mt-1 text-[11px] text-brand-taupe">Every Scoop, A Little Happiness!</p>
            </div>
          ) : (
            <div className="flex justify-center py-1 text-brand-pinkDeep" title="Phase 1 Admin">
              <IceCreamCone className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div
            className="fixed inset-0 bg-brand-chocolate/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-white shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-brand-border px-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoImg}
                  alt="Scoopy Bliss Logo"
                  className="h-10 w-10 rounded-xl border border-brand-border object-contain p-0.5"
                />
                <div>
                  <p className="font-heading text-sm font-bold text-brand-chocolate">Scoopy Bliss</p>
                  <p className="text-[11px] font-medium text-brand-pinkDeep">Admin Console</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl p-2 text-brand-taupe hover:bg-brand-paleBlush"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-brand-border bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-brand-border p-2 text-brand-chocolate hover:bg-brand-paleBlush lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="truncate font-heading text-lg font-bold text-brand-chocolate sm:text-xl">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-pinkDeep px-1 text-[10px] font-bold text-white">
                    {notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-brand-border bg-white p-4 shadow-elevated">
                  <div className="flex items-center justify-between">
                    <p className="font-heading text-sm font-bold text-brand-chocolate">Notifications</p>
                    <Link
                      to="/admin/activity"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-brand-pinkDeep hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="mt-2 text-xs leading-relaxed text-brand-taupe">
                      No unread notifications. Low-stock and system alerts appear here automatically.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className="rounded-xl border border-brand-border bg-brand-paleBlush/35 p-2.5 text-xs"
                        >
                          <p className="font-semibold text-brand-chocolate">{n.title}</p>
                          <p className="mt-0.5 text-brand-charcoal">{n.message}</p>
                          <button
                            type="button"
                            onClick={async () => {
                              await markNotificationRead(n.id).catch(() => {});
                              setNotifications((prev) => prev.filter((item) => item.id !== n.id));
                            }}
                            className="mt-1 text-[11px] font-semibold text-brand-pinkDeep hover:underline"
                          >
                            Mark read
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-brand-border bg-white px-3 py-1.5 text-left hover:bg-brand-paleBlush"
                aria-expanded={profileOpen}
              >
                <UserCircle2 className="h-6 w-6 text-brand-pinkDeep" aria-hidden="true" />
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-brand-chocolate">
                    {profile?.full_name || 'Administrator'}
                  </p>
                  <p className="text-[11px] text-brand-taupe">{profile?.email || user?.email}</p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-brand-border bg-white p-2 shadow-elevated">
                  <div className="border-b border-brand-border px-3 py-2">
                    <p className="text-xs font-semibold text-brand-chocolate">
                      {profile?.full_name || 'Scoopy Bliss Admin'}
                    </p>
                    <p className="truncate text-[11px] text-brand-taupe">{profile?.email || user?.email}</p>
                    <span className="mt-1 inline-block rounded-full bg-brand-lightPink px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-chocolate">
                      {profile?.role || 'admin'}
                    </span>
                  </div>
                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-brand-chocolate hover:bg-brand-paleBlush"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Profile &amp; Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-brand-error hover:bg-[#FFF5F5]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="admin-main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
