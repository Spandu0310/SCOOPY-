import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpDown, Boxes, History, PackageX, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { StatCard } from '../../components/ui/StatCard';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  adjustProductStock,
  listInventory,
  listStockMovements,
  updateMinStockLevel,
} from '../../services/inventoryService';
import { formatDateTime } from '../../utils/formatters';
import { validateStockAdjustment } from '../../utils/validators';

export function InventoryPage() {
  const toast = useToast();
  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    movement_type: 'restock',
    quantity_delta: '',
    reason: '',
    note: '',
  });
  const [adjustErrors, setAdjustErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invRes, movRes] = await Promise.all([
        listInventory({ search: debouncedSearch, stockFilter, page, pageSize }),
        listStockMovements({ limit: 40 }),
      ]);
      setItems(invRes.items);
      setTotal(invRes.total);
      setMovements(movRes);
    } catch (err) {
      setError(err.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, stockFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const lowCount = items.filter((p) => p.availability_status === 'low_stock').length;
  const outCount = items.filter((p) => p.availability_status === 'out_of_stock' || p.stock_quantity === 0).length;

  const openAdjust = (prod) => {
    setAdjustModal(prod);
    setAdjustForm({ movement_type: 'restock', quantity_delta: '', reason: '', note: '' });
    setAdjustErrors({});
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustModal) return;

    let delta = Number(adjustForm.quantity_delta);
    if (adjustForm.movement_type === 'damage' && delta > 0) {
      delta = -delta;
    }

    const errs = validateStockAdjustment(
      { product_id: adjustModal.id, quantity_delta: delta, reason: adjustForm.reason },
      adjustModal.stock_quantity
    );
    if (Object.keys(errs).length > 0) {
      setAdjustErrors(errs);
      return;
    }

    setSaving(true);
    try {
      await adjustProductStock({
        productId: adjustModal.id,
        quantityDelta: delta,
        movementType: adjustForm.movement_type,
        reason: adjustForm.reason,
        note: adjustForm.note,
      });
      toast.success(`Stock updated for "${adjustModal.name}".`);
      setAdjustModal(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleMinLevelBlur = async (prod, newVal) => {
    const num = Number(newVal);
    if (Number.isNaN(num) || num < 0 || num === prod.min_stock_level) return;
    try {
      await updateMinStockLevel(prod.id, num, prod.name);
      toast.success(`Minimum stock level updated for "${prod.name}".`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Inventory &amp; Stock</h2>
          <p className="text-sm text-brand-taupe">
            Manage product stock quantities, minimum thresholds, and atomic stock movement history.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('stock')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'stock'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Stock Levels
          </button>
          <button
            type="button"
            onClick={() => setTab('movements')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'movements'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Movement History ({movements.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Products Shown" value={total} icon={Boxes} accent="pink" />
        <StatCard title="Low Stock (Page)" value={lowCount} icon={AlertTriangle} accent="peach" />
        <StatCard title="Out of Stock (Page)" value={outCount} icon={PackageX} accent="pink" />
      </div>

      {tab === 'stock' ? (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search product name or SKU..."
                aria-label="Search inventory"
                className="w-full rounded-xl border border-brand-border py-2 pl-10 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>

            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by stock status"
              className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
            >
              <option value="">All Stock States</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          {loading ? (
            <LoadingState message="Loading inventory..." />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No inventory records match"
              description="Add products or adjust filters to manage stock levels."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                    <tr>
                      <th className="pb-3 pr-4">Product</th>
                      <th className="pb-3 pr-4">Category</th>
                      <th className="pb-3 pr-4">Stock Qty</th>
                      <th className="pb-3 pr-4">Min Level</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {items.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-brand-chocolate">{p.name}</p>
                          <p className="font-mono text-xs text-brand-taupe">{p.sku || 'No SKU'}</p>
                        </td>
                        <td className="py-3.5 pr-4 text-brand-charcoal">{p.categories?.name || '—'}</td>
                        <td className="py-3.5 pr-4 font-heading text-base font-bold text-brand-chocolate">
                          {p.stock_quantity}
                        </td>
                        <td className="py-3.5 pr-4">
                          <input
                            type="number"
                            min="0"
                            defaultValue={p.min_stock_level}
                            onBlur={(e) => handleMinLevelBlur(p, e.target.value)}
                            aria-label={`Minimum stock level for ${p.name}`}
                            className="w-20 rounded-lg border border-brand-border px-2.5 py-1 text-sm"
                          />
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={p.availability_status} />
                        </td>
                        <td className="py-3.5 text-right">
                          <Button variant="secondary" size="sm" onClick={() => openAdjust(p)}>
                            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                            Adjust Stock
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
        </>
      ) : movements.length === 0 ? (
        <EmptyState
          icon={History}
          title="No stock movements recorded yet"
          description="Every restock or stock adjustment automatically creates an audited movement entry."
        />
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
              <tr>
                <th className="pb-3 pr-4">Product</th>
                <th className="pb-3 pr-4">Type</th>
                <th className="pb-3 pr-4">Change</th>
                <th className="pb-3 pr-4">Before → After</th>
                <th className="pb-3 pr-4">Reason</th>
                <th className="pb-3">Actor &amp; Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                    {m.products?.name || 'Product'}
                  </td>
                  <td className="py-3 pr-4 capitalize">{m.movement_type}</td>
                  <td
                    className={`py-3 pr-4 font-bold ${
                      m.quantity_delta > 0 ? 'text-brand-success' : 'text-brand-error'
                    }`}
                  >
                    {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {m.previous_quantity} → <strong>{m.new_quantity}</strong>
                  </td>
                  <td className="py-3 pr-4 text-xs text-brand-charcoal">
                    {m.reason}
                    {m.reference_note && <span className="block text-brand-taupe">{m.reference_note}</span>}
                  </td>
                  <td className="py-3 text-xs text-brand-taupe">
                    <div>{m.actor_name || 'Admin'}</div>
                    <div>{formatDateTime(m.created_at)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(adjustModal)}
        onClose={() => setAdjustModal(null)}
        title={adjustModal ? `Adjust Stock: ${adjustModal.name}` : 'Adjust Stock'}
        subtitle={adjustModal ? `Current stock: ${adjustModal.stock_quantity} unit(s)` : ''}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-type" className="mb-1 block text-sm font-medium">Movement Type</label>
              <select
                id="inv-type"
                value={adjustForm.movement_type}
                onChange={(e) => setAdjustForm((p) => ({ ...p, movement_type: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="restock">Restock (+)</option>
                <option value="adjustment">Manual Adjustment (+/-)</option>
                <option value="damage">Spoilage / Damage (-)</option>
                <option value="return">Customer Return (+)</option>
              </select>
            </div>
            <div>
              <label htmlFor="inv-delta" className="mb-1 block text-sm font-medium">
                Quantity Change *
              </label>
              <input
                id="inv-delta"
                type="number"
                value={adjustForm.quantity_delta}
                onChange={(e) => setAdjustForm((p) => ({ ...p, quantity_delta: e.target.value }))}
                placeholder={adjustForm.movement_type === 'adjustment' ? 'e.g. 10 or -3' : 'e.g. 15'}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {adjustErrors.quantity_delta && (
                <p className="mt-1 text-xs text-brand-error">{adjustErrors.quantity_delta}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="inv-reason" className="mb-1 block text-sm font-medium">Reason *</label>
            <input
              id="inv-reason"
              type="text"
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="e.g. Fresh morning batch restocked"
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
            {adjustErrors.reason && <p className="mt-1 text-xs text-brand-error">{adjustErrors.reason}</p>}
          </div>

          <div>
            <label htmlFor="inv-note" className="mb-1 block text-sm font-medium">Reference Note (optional)</label>
            <input
              id="inv-note"
              type="text"
              value={adjustForm.note}
              onChange={(e) => setAdjustForm((p) => ({ ...p, note: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setAdjustModal(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Record Stock Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
