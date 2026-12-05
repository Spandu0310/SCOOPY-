import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderTree,
  IndianRupee,
  Package,
  PackageCheck,
  PackageX,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getDashboardData } from '../../services/dashboardService';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState message="Loading live store summary..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { summary, topProducts, recentOrders, recentActivity = [] } = data;
  const hasSales = Number(summary.valid_sales_orders || 0) > 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-border bg-gradient-to-r from-brand-lightPink/70 via-white to-brand-peach/60 p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-pinkDeep">
              Scoopy Bliss Operations Overview
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-brand-chocolate">
              Database-Driven Store Summary
            </h2>
            <p className="mt-1 text-sm text-brand-charcoal">
              All counts and sales metrics come directly from live Supabase records. Sample catalogue items are marked as Dev Seed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/products">
              <Button size="sm">Manage Products</Button>
            </Link>
            <Link to="/admin/inventory">
              <Button variant="secondary" size="sm">Inventory</Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Core Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Products"
          value={summary.total_products}
          subtitle={`${summary.active_products} active · ${summary.inactive_products} inactive`}
          icon={Package}
          accent="pink"
        />
        <StatCard
          title="Active Products"
          value={summary.active_products}
          icon={PackageCheck}
          accent="green"
        />
        <StatCard
          title="Total Categories"
          value={summary.total_categories}
          icon={FolderTree}
          accent="pink"
        />
        <StatCard
          title="Low Stock"
          value={summary.low_stock_products ?? 0}
          subtitle="At or below min stock"
          icon={AlertTriangle}
          accent="peach"
        />
        <StatCard
          title="Out of Stock"
          value={summary.out_of_stock_products ?? 0}
          icon={PackageX}
          accent="pink"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Orders" value={summary.total_orders} icon={ShoppingBag} accent="pink" />
        <StatCard
          title="Pending Orders"
          value={summary.pending_orders}
          subtitle="Placed through Out for Delivery"
          icon={Clock}
          accent="peach"
        />
        <StatCard
          title="Completed Orders"
          value={summary.completed_orders}
          subtitle="Delivered orders"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard title="Total Customers" value={summary.total_customers} icon={Users} accent="pink" />
      </div>

      {/* Sales Summary & Best-Sellers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">Revenue Summary</h3>
            <IndianRupee className="h-5 w-5 text-brand-pinkDeep" aria-hidden="true" />
          </div>
          {hasSales ? (
            <div className="mt-5 space-y-3">
              <div className="rounded-xl bg-brand-paleBlush/60 p-4">
                <p className="text-xs font-semibold uppercase text-brand-taupe">Valid Paid Revenue</p>
                <p className="mt-1 font-heading text-3xl font-bold text-brand-chocolate">
                  {formatINR(summary.valid_sales_total)}
                </p>
                <p className="mt-1 text-xs text-brand-charcoal">
                  Across {summary.valid_sales_orders} paid non-cancelled/non-refunded order(s).
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={IndianRupee}
                title="No sales records yet"
                description="Valid paid orders will appear here automatically once customer ordering is active in later phases."
              />
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">
              Product Performance
            </h3>
            <TrendingUp className="h-5 w-5 text-brand-pinkDeep" aria-hidden="true" />
          </div>
          {topProducts.length > 0 ? (
            <ul className="mt-4 divide-y divide-brand-border">
              {topProducts.map((item) => (
                <li key={item.product_id || item.product_name} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-brand-chocolate">{item.product_name}</p>
                    <p className="text-xs text-brand-taupe">{item.units_sold} unit(s) sold</p>
                  </div>
                  <p className="font-semibold text-brand-chocolate">{formatINR(item.total_revenue)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={TrendingUp}
                title="No best-selling products yet"
                description="Product performance rankings appear here only when real order-item records exist."
              />
            </div>
          )}
        </section>
      </div>

      {/* Recent Orders & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-brand-pinkDeep hover:underline">
              View all orders
            </Link>
          </div>
          {recentOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                    <th className="pb-3 pr-4">Order #</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 pr-4 font-semibold text-brand-chocolate">{order.order_number}</td>
                      <td className="py-3 pr-4 text-brand-charcoal">{order.customer_name_snapshot}</td>
                      <td className="py-3 pr-4"><StatusBadge status={order.status} /></td>
                      <td className="py-3 font-semibold text-brand-chocolate">{formatINR(order.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={ShoppingBag}
              title="No orders placed yet"
              description="Orders will appear here once the customer storefront and checkout are built in later phases."
            />
          )}
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">Recent Activity</h3>
            <Link to="/admin/activity" className="text-xs font-semibold text-brand-pinkDeep hover:underline">
              View all logs
            </Link>
          </div>
          {recentActivity.length > 0 ? (
            <ul className="divide-y divide-brand-border">
              {recentActivity.map((act) => (
                <li key={act.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-brand-chocolate">
                      {act.actor_name || 'Admin'} · <span className="font-mono">{act.action}</span>
                    </p>
                    <p className="text-brand-taupe">
                      {act.entity_type}: {act.entity_label || act.entity_id || '—'}
                    </p>
                  </div>
                  <span className="shrink-0 text-brand-taupe">{formatDateTime(act.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No recent activity logged"
              description="Creates, updates, stock adjustments, and deletions will appear here automatically."
            />
          )}
        </section>
      </div>
    </div>
  );
}
