import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Calendar, IndianRupee, ShoppingBag, TrendingUp } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getReportsData } from '../../services/reportService';
import { formatINR } from '../../utils/formatters';
import { ORDER_STATUSES } from '../../utils/orderTransitions';

export function ReportsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getReportsData({ dateFrom, dateTo });
      setReport(result);
    } catch (err) {
      setError(err.message || 'Failed to generate reports.');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">Sales &amp; Order Reports</h2>
            <p className="mt-1 text-xs text-brand-taupe">
              <strong>Calculation rule:</strong> Valid sales include only orders with{' '}
              <code>payment_status = &quot;paid&quot;</code> and status not equal to{' '}
              <code>Cancelled</code> or <code>Refunded</code>.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <div>
              <label htmlFor="rep-from" className="mb-1 block text-xs font-medium text-brand-chocolate">
                From Date
              </label>
              <input
                id="rep-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-xl border border-brand-border px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rep-to" className="mb-1 block text-xs font-medium text-brand-chocolate">
                To Date
              </label>
              <input
                id="rep-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-xl border border-brand-border px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>
            <Button type="submit" size="md">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Apply
            </Button>
            {(dateFrom || dateTo) && (
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Reset
              </Button>
            )}
          </form>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Calculating report metrics from database records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Orders in Range"
              value={report.summary.totalOrders}
              icon={ShoppingBag}
              accent="pink"
            />
            <StatCard
              title="Valid Paid Orders"
              value={report.summary.validSalesCount}
              subtitle="Excludes unpaid, cancelled & refunded"
              icon={BarChart3}
              accent="green"
            />
            <StatCard
              title="Valid Sales Total"
              value={formatINR(report.summary.validSalesTotal)}
              icon={IndianRupee}
              accent="peach"
            />
          </div>

          {/* Order Status Summary */}
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">Order Status Summary</h3>
            {report.summary.totalOrders === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={BarChart3}
                  title="No order data for the selected range"
                  description="Once real orders are placed, counts per order status will be summarized here."
                />
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {ORDER_STATUSES.map((status) => (
                  <div key={status} className="rounded-xl border border-brand-border bg-brand-cream/50 p-3">
                    <StatusBadge status={status} />
                    <p className="mt-2 font-heading text-xl font-bold text-brand-chocolate">
                      {report.summary.statusCounts[status] || 0}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Product Performance */}
          <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">Product Performance</h3>
            {report.productPerformance.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={TrendingUp}
                  title="No product sales recorded"
                  description="Product revenue and units sold appear only when valid paid order items exist."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                      <th className="pb-3 pr-4">Product</th>
                      <th className="pb-3 pr-4">Orders</th>
                      <th className="pb-3 pr-4">Units Sold</th>
                      <th className="pb-3">Valid Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {report.productPerformance.map((item) => (
                      <tr key={item.product_id || item.product_name}>
                        <td className="py-3 pr-4 font-semibold text-brand-chocolate">{item.product_name}</td>
                        <td className="py-3 pr-4 text-brand-charcoal">{item.order_count}</td>
                        <td className="py-3 pr-4 text-brand-charcoal">{item.units_sold}</td>
                        <td className="py-3 font-semibold text-brand-chocolate">
                          {formatINR(item.total_revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
