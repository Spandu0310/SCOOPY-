import { useCallback, useEffect, useState } from 'react';
import { Check, Edit2, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  deleteCustomizationGroup,
  deleteCustomizationOption,
  getProductAssignedGroupIds,
  listCustomizationGroups,
  saveCustomizationGroup,
  saveCustomizationOption,
  syncProductCustomizationGroups,
} from '../../services/customizationService';
import { listAllProductsBrief } from '../../services/productService';
import { formatINR } from '../../utils/formatters';
import { validateCustomizationGroup, validateCustomizationOption } from '../../utils/validators';

export function CustomizationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('groups');
  const [groups, setGroups] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [assignedGroupIds, setAssignedGroupIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Group Modal
  const [groupModal, setGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    selection_type: 'multiple',
    is_required: false,
    min_selections: 0,
    max_selections: 3,
    is_active: true,
  });
  const [groupErrors, setGroupErrors] = useState({});

  // Option Modal
  const [optionModal, setOptionModal] = useState(false);
  const [editingOption, setEditingOption] = useState(null);
  const [optionForm, setOptionForm] = useState({
    group_id: '',
    name: '',
    additional_charge: '0',
    display_order: 0,
    is_active: true,
  });
  const [optionErrors, setOptionErrors] = useState({});

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [grps, prods] = await Promise.all([
        listCustomizationGroups(),
        listAllProductsBrief(),
      ]);
      setGroups(grps);
      setProducts(prods);
      setSelectedProductId((prev) => prev || prods[0]?.id || '');
    } catch (err) {
      setError(err.message || 'Failed to load customizations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedProductId) return;
    getProductAssignedGroupIds(selectedProductId)
      .then(setAssignedGroupIds)
      .catch((err) => toast.error(err.message));
  }, [selectedProductId, toast]);

  const handleSaveGroup = async (e) => {
    e.preventDefault();
    const errs = validateCustomizationGroup(groupForm);
    if (Object.keys(errs).length > 0) {
      setGroupErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveCustomizationGroup(groupForm, editingGroup?.id);
      toast.success(editingGroup ? 'Customization group updated.' : 'Customization group created.');
      setGroupModal(false);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOption = async (e) => {
    e.preventDefault();
    const errs = validateCustomizationOption(optionForm);
    if (Object.keys(errs).length > 0) {
      setOptionErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveCustomizationOption(optionForm, editingOption?.id);
      toast.success(editingOption ? 'Option updated.' : 'Option added.');
      setOptionModal(false);
      await loadAll();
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
      if (deleteTarget.type === 'group') {
        await deleteCustomizationGroup(deleteTarget.id);
      } else {
        await deleteCustomizationOption(deleteTarget.id);
      }
      toast.success('Deleted successfully.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleGroupAssignment = (groupId) => {
    setAssignedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const handleSaveAssignments = async () => {
    if (!selectedProductId) return;
    setSaving(true);
    try {
      await syncProductCustomizationGroups(selectedProductId, assignedGroupIds);
      toast.success('Product customization assignments saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading customization groups..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Customization Groups &amp; Options
          </h2>
          <p className="text-sm text-brand-taupe">
            Configure toppings, sauces, cake decorations, birthday messages, extra charges, and product assignments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('groups')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'groups'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Groups &amp; Options
          </button>
          <button
            type="button"
            onClick={() => setTab('assignments')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'assignments'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Assign to Products
          </button>
        </div>
      </div>

      {tab === 'groups' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingGroup(null);
                setGroupForm({
                  name: '',
                  description: '',
                  selection_type: 'multiple',
                  is_required: false,
                  min_selections: 0,
                  max_selections: 3,
                  is_active: true,
                });
                setGroupErrors({});
                setGroupModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Customization Group
            </Button>
          </div>

          {groups.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="No customization groups yet"
              description="Create groups like Sundae Toppings, Sauces, or Cake Decoration."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-card"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-base font-bold text-brand-chocolate">
                            {group.name}
                          </h3>
                          <StatusBadge status={group.is_active ? 'active' : 'inactive'} />
                          {group.is_seed_data && <StatusBadge status="seed" />}
                        </div>
                        <p className="mt-1 text-xs text-brand-taupe">
                          Type: <strong className="capitalize">{group.selection_type}</strong> ·{' '}
                          {group.is_required ? 'Required' : 'Optional'} · Min {group.min_selections} / Max{' '}
                          {group.max_selections}
                        </p>
                        {group.description && (
                          <p className="mt-1 text-xs text-brand-charcoal">{group.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingGroup(group);
                            setGroupForm({
                              name: group.name,
                              description: group.description || '',
                              selection_type: group.selection_type,
                              is_required: group.is_required,
                              min_selections: group.min_selections,
                              max_selections: group.max_selections,
                              is_active: group.is_active,
                            });
                            setGroupErrors({});
                            setGroupModal(true);
                          }}
                          aria-label={`Edit ${group.name}`}
                        >
                          <Edit2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget({ type: 'group', id: group.id, name: group.name })}
                          aria-label={`Delete ${group.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {/* Options list */}
                    <div className="mt-4 space-y-2 border-t border-brand-border pt-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase text-brand-taupe">
                          Options ({group.customization_options.length})
                        </p>
                        {group.selection_type !== 'text' && (
                          <Button
                            variant="soft"
                            size="sm"
                            onClick={() => {
                              setEditingOption(null);
                              setOptionForm({
                                group_id: group.id,
                                name: '',
                                additional_charge: '0',
                                display_order: group.customization_options.length + 1,
                                is_active: true,
                              });
                              setOptionErrors({});
                              setOptionModal(true);
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add Option
                          </Button>
                        )}
                      </div>

                      {group.selection_type === 'text' ? (
                        <p className="text-xs text-brand-taupe">
                          Free-text input group (e.g., birthday cake inscription).
                        </p>
                      ) : group.customization_options.length === 0 ? (
                        <p className="text-xs text-brand-taupe">No options added yet.</p>
                      ) : (
                        <ul className="divide-y divide-brand-border rounded-xl border border-brand-border bg-brand-cream/40">
                          {group.customization_options.map((opt) => (
                            <li
                              key={opt.id}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-brand-chocolate">{opt.name}</span>
                                {!opt.is_active && <StatusBadge status="inactive" />}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-brand-pinkDeep">
                                  +{formatINR(opt.additional_charge)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingOption(opt);
                                    setOptionForm({
                                      group_id: opt.group_id,
                                      name: opt.name,
                                      additional_charge: String(opt.additional_charge),
                                      display_order: opt.display_order ?? 0,
                                      is_active: opt.is_active,
                                    });
                                    setOptionErrors({});
                                    setOptionModal(true);
                                  }}
                                  className="rounded p-1 text-brand-charcoal hover:bg-white"
                                  aria-label={`Edit ${opt.name}`}
                                >
                                  <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({ type: 'option', id: opt.id, name: opt.name })
                                  }
                                  className="rounded p-1 text-brand-error hover:bg-white"
                                  aria-label={`Delete ${opt.name}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-5">
          <div className="max-w-md">
            <label htmlFor="cust-prod" className="mb-1.5 block text-sm font-medium text-brand-chocolate">
              Select Product
            </label>
            <select
              id="cust-prod"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => {
              const checked = assignedGroupIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGroupAssignment(g.id)}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                    checked
                      ? 'border-brand-pinkDeep bg-brand-paleBlush/60'
                      : 'border-brand-border bg-white hover:bg-brand-cream/50'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? 'border-brand-pinkDeep bg-brand-pinkDeep text-white'
                        : 'border-brand-border bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </span>
                  <div>
                    <p className="font-semibold text-sm text-brand-chocolate">{g.name}</p>
                    <p className="text-xs text-brand-taupe capitalize">
                      {g.selection_type} · {g.customization_options.length} option(s)
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button onClick={handleSaveAssignments} loading={saving} disabled={!selectedProductId}>
              Save Product Customizations
            </Button>
          </div>
        </div>
      )}

      {/* Group Modal */}
      <Modal
        open={groupModal}
        onClose={() => setGroupModal(false)}
        title={editingGroup ? 'Edit Customization Group' : 'Create Customization Group'}
      >
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div>
            <label htmlFor="cg-name" className="mb-1 block text-sm font-medium">Group Name *</label>
            <input
              id="cg-name"
              type="text"
              value={groupForm.name}
              onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
            {groupErrors.name && <p className="mt-1 text-xs text-brand-error">{groupErrors.name}</p>}
          </div>
          <div>
            <label htmlFor="cg-desc" className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              id="cg-desc"
              rows={2}
              value={groupForm.description}
              onChange={(e) => setGroupForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cg-type" className="mb-1 block text-sm font-medium">Selection Type</label>
              <select
                id="cg-type"
                value={groupForm.selection_type}
                onChange={(e) => setGroupForm((p) => ({ ...p, selection_type: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm"
              >
                <option value="single">Single Choice</option>
                <option value="multiple">Multiple Choice</option>
                <option value="text">Text Input</option>
              </select>
            </div>
            <div>
              <label htmlFor="cg-min" className="mb-1 block text-sm font-medium">Min Selections</label>
              <input
                id="cg-min"
                type="number"
                min="0"
                value={groupForm.min_selections}
                onChange={(e) => setGroupForm((p) => ({ ...p, min_selections: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {groupErrors.min_selections && (
                <p className="mt-1 text-xs text-brand-error">{groupErrors.min_selections}</p>
              )}
            </div>
            <div>
              <label htmlFor="cg-max" className="mb-1 block text-sm font-medium">Max Selections</label>
              <input
                id="cg-max"
                type="number"
                min="1"
                value={groupForm.max_selections}
                onChange={(e) => setGroupForm((p) => ({ ...p, max_selections: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {groupErrors.max_selections && (
                <p className="mt-1 text-xs text-brand-error">{groupErrors.max_selections}</p>
              )}
            </div>
          </div>

          <div className="flex gap-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={groupForm.is_required}
                onChange={(e) => setGroupForm((p) => ({ ...p, is_required: e.target.checked }))}
              />
              Required Selection
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={groupForm.is_active}
                onChange={(e) => setGroupForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setGroupModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Group</Button>
          </div>
        </form>
      </Modal>

      {/* Option Modal */}
      <Modal
        open={optionModal}
        onClose={() => setOptionModal(false)}
        title={editingOption ? 'Edit Option' : 'Add Option'}
        size="sm"
      >
        <form onSubmit={handleSaveOption} className="space-y-4">
          <div>
            <label htmlFor="co-name" className="mb-1 block text-sm font-medium">Option Name *</label>
            <input
              id="co-name"
              type="text"
              value={optionForm.name}
              onChange={(e) => setOptionForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
            {optionErrors.name && <p className="mt-1 text-xs text-brand-error">{optionErrors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="co-charge" className="mb-1 block text-sm font-medium">Extra Charge (₹)</label>
              <input
                id="co-charge"
                type="number"
                step="0.01"
                min="0"
                value={optionForm.additional_charge}
                onChange={(e) => setOptionForm((p) => ({ ...p, additional_charge: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {optionErrors.additional_charge && (
                <p className="mt-1 text-xs text-brand-error">{optionErrors.additional_charge}</p>
              )}
            </div>
            <div>
              <label htmlFor="co-order" className="mb-1 block text-sm font-medium">Order</label>
              <input
                id="co-order"
                type="number"
                value={optionForm.display_order}
                onChange={(e) => setOptionForm((p) => ({ ...p, display_order: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={optionForm.is_active}
              onChange={(e) => setOptionForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setOptionModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Option</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Confirm Deletion"
        confirmLabel="Delete"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
