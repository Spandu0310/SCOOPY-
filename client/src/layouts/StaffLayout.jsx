import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CheckSquare,
  ChefHat,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import logoImg from '../assets/scoopy-bliss-logo.png';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { listStaffNotifications, markStaffNotificationRead } from '../services/staffPanelService';
import { formatRoleLabel } from '../utils/rbac';

const STAFF_NAV_ITEMS = [
  { to: '/staff', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard.view', end: true },
  { to: '/staff/orders', label: 'Order Processing', icon: ShoppingBag, perm: 'orders.view' },
  { to: '/staff/kitchen', label: 'Kitchen Prep', icon: ChefHat, perm: 'kitchen.view' },
  { to: '/staff/deliveries', label: 'Deliveries', icon: Truck, perm: 'delivery.view' },
  { to: '/staff/inventory', label: 'Inventory', icon: Boxes, perm: 'inventory.view' },
  { to: '/staff/support', label: 'Customer Support', icon: Headphones, perm: 'support.view' },
  { to: '/staff/tasks', label: 'Tasks', icon: CheckSquare, perm: 'tasks.view' },
  { to: '/staff/reports', label: 'Reports', icon: BarChart3, perm: 'reports.view' },
  { to: '/staff/activity', label: 'Activity Logs', icon: Activity, perm: 'staff.view' },
  { to: '/staff/profile', label: 'My Profile', icon: User, perm: null },
];

export function StaffLayout() {
  const { profile, user, staffRole, hasPermission, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const visibleNav = STAFF_NAV_ITEMS.filter((item) => !item.perm || hasPermission(item.perm));

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    listStaffNotifications({ limit: 8 }).then(setNotifications).catch(() => {});
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of Staff Panel.');
    navigate('/staff/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-brand-cream text-brand-chocolate">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-brand-border bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-brand-border px-5 py-4">
          <img src={logoImg} alt="Scoopy Bliss" className="h-10 w-auto object-contain" />
          <div className="min-w-0">
            <span className="block truncate font-heading text-sm font-bold text-brand-chocolate">
              Scoopy Bliss
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-brand-pinkDeep">
              Staff Portal
            </span>
          </div>
        </div>

        <nav aria-label="Staff navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-pinkDeep text-white shadow-card'
                      : 'text-brand-charcoal hover:bg-brand-paleBlush/70 hover:text-brand-chocolate'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-brand-border p-4">
          <p className="truncate text-xs font-bold text-brand-chocolate">
            {profile?.full_name || user?.email}
          </p>
          <p className="text-[11px] font-medium text-brand-pinkDeep">
            {formatRoleLabel(staffRole)}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border py-2 text-xs font-semibold text-brand-error hover:bg-[#FFF5F5]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-brand-chocolate/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex h-full w-64 flex-col bg-white p-4 shadow-elevated">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <span className="font-heading text-sm font-bold text-brand-pinkDeep">Staff Portal</span>
              <button type="button" onClick={() => setMobileOpen(false)} className="p-1 text-brand-taupe">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-brand-pinkDeep text-white' : 'text-brand-charcoal'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-brand-border py-2 text-xs font-semibold text-brand-error"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-border bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open staff menu"
              className="rounded-xl p-2 text-brand-chocolate hover:bg-brand-paleBlush lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-heading text-base font-bold text-brand-chocolate">
                {formatRoleLabel(staffRole)} Workspace
              </h1>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Staff notifications"
              className="relative rounded-full border border-brand-border p-2 text-brand-chocolate hover:bg-brand-paleBlush"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand-pinkDeep px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl border border-brand-border bg-white p-4 shadow-elevated">
                <h3 className="font-heading text-xs font-bold uppercase text-brand-taupe">
                  Notifications
                </h3>
                {notifications.length === 0 ? (
                  <p className="mt-3 text-xs text-brand-taupe">No notifications yet.</p>
                ) : (
                  <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {notifications.map((n) => (
                      <li
                        key={n.id}
                        onClick={async () => {
                          if (!n.is_read) {
                            await markStaffNotificationRead(n.id);
                            setNotifications((prev) =>
                              prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))
                            );
                          }
                        }}
                        className={`cursor-pointer rounded-xl p-2.5 text-xs ${
                          n.is_read ? 'bg-brand-cream/40 text-brand-taupe' : 'bg-brand-paleBlush/60 text-brand-chocolate'
                        }`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5 text-[11px]">{n.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
