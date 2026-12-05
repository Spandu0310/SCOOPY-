import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Receipt, Trash2, Truck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  addSupplierPurchase,
  deleteSupplier,
  listSupplierPurchases,
  listSuppliers,
  saveSupplier,
} from '../../services/supplierService';
import { formatDateTime, formatINR } from '../../utils/formatters';
import { validateSupplier } from '../../utils/validators';

const INITIAL_SUPPLIER = {
  name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: '',
  supply_category: 'ingredients',
  status: 'active',
  notes: '',
};

export function SuppliersPage() {
  const toast = useToast();
  const [tab, setTab] = useState('suppliers');
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_SUPPLIER);
  const [formErrors, setFormErrors] = useState({});

  const [purchaseModal, setPurchaseModal] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: '',
    reference_number: '',
    item_summary: '',
    total_amount: '',
    notes: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, p] = await Promise.all([listSuppliers(), listSupplierPurchases()]);
      setSuppliers(s);
      setPurchases(p);
    } catch (err) {
      setError(err.message || 'Failed to load suppliers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateSupplier(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveSupplier(form, editing?.id);
      toast.success(editing ? 'Supplier updated.' : 'Supplier added.');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddPurchase = async (e) => {
    e.preventDefault();
    if (!purchaseForm.supplier_id || !purchaseForm.item_summary.trim()) {
      toast.error('Supplier and item summary are required.');
      return;
    }
    setSaving(true);
    try {
      await addSupplierPurchase(purchaseForm);
      toast.success('Purchase record saved.');
      setPurchaseModal(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteSupplier(deleteTarget);
      toast.success('Supplier deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading suppliers & purchase records..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Suppliers &amp; Purchasing
          </h2>
          <p className="text-sm text-brand-taupe">
            Manage dessert ingredient, dairy, bakery, and packaging suppliers and purchase logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'suppliers'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Suppliers ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('purchases')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'purchases'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Purchase Records ({purchases.length})
          </button>
        </div>
      </div>

      {tab === 'suppliers' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditing(null);
                setForm(INITIAL_SUPPLIER);
                setFormErrors({});
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Supplier
            </Button>
          </div>

          {suppliers.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No suppliers recorded yet"
              description="Add verified ingredient, dairy, or packaging suppliers as your business confirms them."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Supplier</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Contact</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {suppliers.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-brand-chocolate">{s.name}</p>
                        {s.address && <p className="text-xs text-brand-taupe">{s.address}</p>}
                      </td>
                      <td className="py-3.5 pr-4 capitalize">{s.supply_category}</td>
                      <td className="py-3.5 pr-4 text-xs">
                        <div>{s.contact_person || '—'}</div>
                        <div className="text-brand-taupe">{s.phone || s.email || '—'}</div>
                      </td>
                      <td className="py-3.5 pr-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditing(s);
                              setForm({
                                name: s.name,
                                contact_person: s.contact_person || '',
                                phone: s.phone || '',
                                email: s.email || '',
                                address: s.address || '',
                                supply_category: s.supply_category,
                                status: s.status,
                                notes: s.notes || '',
                              });
                              setFormErrors({});
                              setModalOpen(true);
                            }}
                          >
                            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(s)}
                            aria-label={`Delete ${s.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              disabled={suppliers.length === 0}
              onClick={() => {
                setPurchaseForm({
                  supplier_id: suppliers[0]?.id || '',
                  reference_number: '',
                  item_summary: '',
                  total_amount: '',
                  notes: '',
                });
                setPurchaseModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Record Purchase
            </Button>
          </div>

          {purchases.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No purchase records yet"
              description="Record ingredient or packaging purchases linked to your suppliers."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Supplier</th>
                    <th className="pb-3 pr-4">Reference</th>
                    <th className="pb-3 pr-4">Items Summary</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {purchases.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-semibold">{p.suppliers?.name || '—'}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{p.reference_number || '—'}</td>
                      <td className="py-3 pr-4 text-xs">{p.item_summary}</td>
                      <td className="py-3 pr-4 font-semibold">{formatINR(p.total_amount)}</td>
                      <td className="py-3 text-xs text-brand-taupe">{formatDateTime(p.purchased_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Supplier Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Supplier: ${editing.name}` : 'Add Supplier'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sup-name" className="mb-1 block text-sm font-medium">Supplier Name *</label>
              <input
                id="sup-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.name && <p className="mt-1 text-xs text-brand-error">{formErrors.name}</p>}
            </div>
            <div>
              <label htmlFor="sup-cat" className="mb-1 block text-sm font-medium">Supply Category</label>
              <select
                id="sup-cat"
                value={form.supply_category}
                onChange={(e) => setForm((p) => ({ ...p, supply_category: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="ingredients">Dessert Ingredients</option>
                <option value="dairy">Dairy &amp; Cream</option>
                <option value="packaging">Insulated Packaging &amp; Boxes</option>
                <option value="bakery">Bakery Supplies</option>
                <option value="equipment">Equipment</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="sup-person" className="mb-1 block text-sm font-medium">Contact Person</label>
              <input
                id="sup-person"
                type="text"
                value={form.contact_person}
                onChange={(e) => setForm((p) => ({ ...p, contact_person: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sup-phone" className="mb-1 block text-sm font-medium">Phone</label>
              <input
                id="sup-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sup-email" className="mb-1 block text-sm font-medium">Email</label>
              <input
                id="sup-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.email && <p className="mt-1 text-xs text-brand-error">{formErrors.email}</p>}
            </div>
            <div>
              <label htmlFor="sup-status" className="mb-1 block text-sm font-medium">Status</label>
              <select
                id="sup-status"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sup-addr" className="mb-1 block text-sm font-medium">Address</label>
            <textarea
              id="sup-addr"
              rows={2}
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="sup-notes" className="mb-1 block text-sm font-medium">Notes</label>
            <textarea
              id="sup-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Supplier</Button>
          </div>
        </form>
      </Modal>

      {/* Purchase Modal */}
      <Modal
        open={purchaseModal}
        onClose={() => setPurchaseModal(false)}
        title="Record Supplier Purchase"
      >
        <form onSubmit={handleAddPurchase} className="space-y-4">
          <div>
            <label htmlFor="pur-sup" className="mb-1 block text-sm font-medium">Supplier *</label>
            <select
              id="pur-sup"
              value={purchaseForm.supplier_id}
              onChange={(e) => setPurchaseForm((p) => ({ ...p, supplier_id: e.target.value }))}
              className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pur-ref" className="mb-1 block text-sm font-medium">Invoice / Reference #</label>
              <input
                id="pur-ref"
                type="text"
                value={purchaseForm.reference_number}
                onChange={(e) => setPurchaseForm((p) => ({ ...p, reference_number: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pur-amt" className="mb-1 block text-sm font-medium">Total Amount (₹)</label>
              <input
                id="pur-amt"
                type="number"
                step="0.01"
                min="0"
                value={purchaseForm.total_amount}
                onChange={(e) => setPurchaseForm((p) => ({ ...p, total_amount: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pur-items" className="mb-1 block text-sm font-medium">Items Summary *</label>
            <textarea
              id="pur-items"
              rows={2}
              value={purchaseForm.item_summary}
              onChange={(e) => setPurchaseForm((p) => ({ ...p, item_summary: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setPurchaseModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Purchase</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Supplier"
        confirmLabel="Delete"
        message={`Delete supplier "${deleteTarget?.name}"? Suppliers with recorded purchases cannot be deleted.`}
      />
    </div>
  );
}
