import { useCallback, useEffect, useState } from 'react';
import { Eye, Search, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { getCustomerDetails, listCustomers } from '../../services/customerService';
import { formatDate, formatDateTime, formatINR } from '../../utils/formatters';

export function CustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listCustomers({ search: debouncedSearch, page, pageSize });
      setCustomers(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCustomer = async (customerId) => {
    setDetailLoading(true);
    try {
      const data = await getCustomerDetails(customerId);
      setDetail(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Customer Records</h2>
          <p className="text-sm text-brand-taupe">
            View customer profiles, saved delivery addresses, and order history.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, or phone..."
            aria-label="Search customers"
            className="w-full rounded-xl border border-brand-border bg-white py-2 pl-10 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading customer records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customer records yet"
          description="Customer records will populate here once customer accounts and orders are enabled in later phases."
        />
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Phone</th>
                  <th className="pb-3 pr-4">Added</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3.5 pr-4 font-semibold text-brand-chocolate">{c.full_name}</td>
                    <td className="py-3.5 pr-4 text-brand-charcoal">{c.email || '—'}</td>
                    <td className="py-3.5 pr-4 text-brand-charcoal">{c.phone || '—'}</td>
                    <td className="py-3.5 pr-4 text-xs text-brand-taupe">{formatDate(c.created_at)}</td>
                    <td className="py-3.5 text-right">
                      <Button variant="secondary" size="sm" onClick={() => openCustomer(c.id)}>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(detail) || detailLoading}
        onClose={() => setDetail(null)}
        title={detail ? detail.customer.full_name : 'Loading Customer...'}
        size="lg"
      >
        {detailLoading ? (
          <LoadingState message="Loading customer details..." />
        ) : (
          detail && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-brand-cream/60 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-brand-taupe">Email</p>
                  <p className="font-semibold">{detail.customer.email || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-brand-taupe">Phone</p>
                  <p className="font-semibold">{detail.customer.phone || '—'}</p>
                </div>
              </div>

              <div>
                <h3 className="font-heading text-sm font-bold text-brand-chocolate">Saved Addresses</h3>
                {detail.addresses.length === 0 ? (
                  <p className="mt-2 text-xs text-brand-taupe">No saved addresses on file.</p>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {detail.addresses.map((addr) => (
                      <div key={addr.id} className="rounded-xl border border-brand-border p-3 text-xs">
                        <p className="font-semibold text-brand-chocolate">
                          {addr.label || 'Address'} {addr.is_default ? '(Default)' : ''}
                        </p>
                        <p className="mt-1">{addr.recipient_name} · {addr.phone}</p>
                        <p className="text-brand-charcoal">
                          {addr.address_line1}
                          {addr.address_line2 ? `, ${addr.address_line2}` : ''}, {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-heading text-sm font-bold text-brand-chocolate">Order History</h3>
                {detail.orders.length === 0 ? (
                  <p className="mt-2 text-xs text-brand-taupe">No orders placed by this customer yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-brand-border rounded-xl border border-brand-border">
                    {detail.orders.map((ord) => (
                      <li key={ord.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                        <div>
                          <span className="font-mono font-semibold text-brand-chocolate">{ord.order_number}</span>
                          <span className="ml-2 text-brand-taupe">{formatDateTime(ord.placed_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={ord.status} />
                          <span className="font-semibold">{formatINR(ord.total_amount)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
