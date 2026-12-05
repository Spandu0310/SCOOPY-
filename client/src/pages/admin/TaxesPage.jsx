import { useCallback, useEffect, useState } from 'react';
import { Edit2, Info, Percent, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { deleteTaxRule, listTaxRules, saveTaxRule } from '../../services/taxService';
import { formatDate } from '../../utils/formatters';
import { validateTaxRule } from '../../utils/validators';

const INITIAL_TAX = {
  name: '',
  hsn_sac_code: '',
  cgst_rate: '0',
  sgst_rate: '0',
  igst_rate: '0',
  is_tax_inclusive: true,
  effective_from: '',
  effective_to: '',
  is_default: false,
  is_active: true,
  notes: '',
};

export function TaxesPage() {
  const toast = useToast();
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_TAX);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await listTaxRules();
      setRules(items);
    } catch (err) {
      setError(err.message || 'Failed to load tax rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateTaxRule(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveTaxRule(form, editing?.id);
      toast.success(editing ? 'Tax rule updated.' : 'Tax rule created.');
      setModalOpen(false);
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
      await deleteTaxRule(deleteTarget);
      toast.success('Tax rule deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading GST & tax rules..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            GST &amp; Tax Configuration
          </h2>
          <p className="text-sm text-brand-taupe">
            Configure CGST, SGST, IGST, and tax-inclusive or tax-exclusive rules once confirmed by the business.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(INITIAL_TAX);
            setFormErrors({});
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Tax Rule
        </Button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-brand-border bg-brand-peach/45 p-4 text-xs text-brand-chocolate">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-pinkDeep" aria-hidden="true" />
        <p>
          GST registration status, GSTIN, and applicable tax percentages are not hardcoded. Confirm exact GST treatment with a tax professional before activating rules for live invoicing.
        </p>
      </div>

      {rules.length === 0 ? (
        <EmptyState
          icon={Percent}
          title="No tax rules configured yet"
          description="Add configurable GST rules (CGST/SGST/IGST) once business tax rates are confirmed."
        />
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
              <tr>
                <th className="pb-3 pr-4">Rule Name</th>
                <th className="pb-3 pr-4">HSN / SAC</th>
                <th className="pb-3 pr-4">CGST / SGST / IGST</th>
                <th className="pb-3 pr-4">Pricing Mode</th>
                <th className="pb-3 pr-4">Effective Dates</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rules.map((r) => (
                <tr key={r.id}>
                  <td className="py-3.5 pr-4 font-semibold text-brand-chocolate">
                    {r.name}
                    {r.is_default && (
                      <span className="ml-2 rounded-full bg-brand-lightPink px-2 py-0.5 text-[10px] font-semibold">
                        Default
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs">{r.hsn_sac_code || '—'}</td>
                  <td className="py-3.5 pr-4 text-xs">
                    {r.cgst_rate}% / {r.sgst_rate}% / {r.igst_rate}%
                  </td>
                  <td className="py-3.5 pr-4 text-xs">
                    {r.is_tax_inclusive ? 'Tax Inclusive' : 'Tax Exclusive'}
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-brand-taupe">
                    {r.effective_from || r.effective_to
                      ? `${formatDate(r.effective_from)} → ${formatDate(r.effective_to)}`
                      : 'Always'}
                  </td>
                  <td className="py-3.5 pr-4">
                    <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditing(r);
                          setForm({
                            name: r.name,
                            hsn_sac_code: r.hsn_sac_code || '',
                            cgst_rate: String(r.cgst_rate),
                            sgst_rate: String(r.sgst_rate),
                            igst_rate: String(r.igst_rate),
                            is_tax_inclusive: r.is_tax_inclusive,
                            effective_from: r.effective_from || '',
                            effective_to: r.effective_to || '',
                            is_default: r.is_default,
                            is_active: r.is_active,
                            notes: r.notes || '',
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
                        onClick={() => setDeleteTarget(r)}
                        aria-label={`Delete ${r.name}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Tax Rule: ${editing.name}` : 'Create Tax Rule'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-name" className="mb-1 block text-sm font-medium">Rule Name *</label>
              <input
                id="tx-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Standard Dessert GST"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.name && <p className="mt-1 text-xs text-brand-error">{formErrors.name}</p>}
            </div>
            <div>
              <label htmlFor="tx-hsn" className="mb-1 block text-sm font-medium">HSN / SAC Code</label>
              <input
                id="tx-hsn"
                type="text"
                value={form.hsn_sac_code}
                onChange={(e) => setForm((p) => ({ ...p, hsn_sac_code: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="tx-cgst" className="mb-1 block text-sm font-medium">CGST (%)</label>
              <input
                id="tx-cgst"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.cgst_rate}
                onChange={(e) => setForm((p) => ({ ...p, cgst_rate: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tx-sgst" className="mb-1 block text-sm font-medium">SGST (%)</label>
              <input
                id="tx-sgst"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.sgst_rate}
                onChange={(e) => setForm((p) => ({ ...p, sgst_rate: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tx-igst" className="mb-1 block text-sm font-medium">IGST (%)</label>
              <input
                id="tx-igst"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.igst_rate}
                onChange={(e) => setForm((p) => ({ ...p, igst_rate: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="flex items-center pt-6">
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.is_tax_inclusive}
                  onChange={(e) => setForm((p) => ({ ...p, is_tax_inclusive: e.target.checked }))}
                />
                Prices are Tax-Inclusive
              </label>
            </div>
            <div>
              <label htmlFor="tx-from" className="mb-1 block text-sm font-medium">Effective From</label>
              <input
                id="tx-from"
                type="date"
                value={form.effective_from}
                onChange={(e) => setForm((p) => ({ ...p, effective_from: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tx-to" className="mb-1 block text-sm font-medium">Effective To</label>
              <input
                id="tx-to"
                type="date"
                value={form.effective_to}
                onChange={(e) => setForm((p) => ({ ...p, effective_to: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.effective_to && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.effective_to}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setForm((p) => ({ ...p, is_default: e.target.checked }))}
              />
              Default Store Tax Rule
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Active
            </label>
          </div>

          <div>
            <label htmlFor="tx-notes" className="mb-1 block text-sm font-medium">Notes</label>
            <textarea
              id="tx-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Tax Rule</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Tax Rule"
        confirmLabel="Delete"
        message={`Delete tax rule "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
