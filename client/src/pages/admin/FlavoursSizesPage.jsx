import { useCallback, useEffect, useState } from 'react';
import { Edit2, Palette, Plus, Ruler, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { listAllProductsBrief } from '../../services/productService';
import {
  deleteFlavour,
  deleteProductVariant,
  deleteSize,
  listFlavours,
  listProductVariants,
  listSizes,
  saveFlavour,
  saveProductVariant,
  saveSize,
} from '../../services/variantService';
import { formatINR } from '../../utils/formatters';
import { validateVariant } from '../../utils/validators';

export function FlavoursSizesPage() {
  const toast = useToast();
  const [tab, setTab] = useState('variants');

  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [variants, setVariants] = useState([]);
  const [flavours, setFlavours] = useState([]);
  const [sizes, setSizes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Variant Modal
  const [variantModal, setVariantModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [variantForm, setVariantForm] = useState({
    flavour_id: '',
    size_id: '',
    variant_label: '',
    sku: '',
    price_difference: '0',
    is_available: true,
    display_order: 0,
  });
  const [variantErrors, setVariantErrors] = useState({});

  // Flavour Modal
  const [flavourModal, setFlavourModal] = useState(false);
  const [editingFlavour, setEditingFlavour] = useState(null);
  const [flavourForm, setFlavourForm] = useState({ name: '', category_scope: 'general', is_active: true });

  // Size Modal
  const [sizeModal, setSizeModal] = useState(false);
  const [editingSize, setEditingSize] = useState(null);
  const [sizeForm, setSizeForm] = useState({ name: '', display_order: 0, is_active: true });

  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prods, flavs, szs] = await Promise.all([
        listAllProductsBrief(),
        listFlavours(),
        listSizes(),
      ]);
      setProducts(prods);
      setFlavours(flavs);
      setSizes(szs);
      setSelectedProductId((prev) => prev || prods[0]?.id || '');
    } catch (err) {
      setError(err.message || 'Failed to load flavours, sizes, and products.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadVariants = useCallback(async (productId) => {
    if (!productId) {
      setVariants([]);
      return;
    }
    try {
      const items = await listProductVariants(productId);
      setVariants(items);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (selectedProductId) loadVariants(selectedProductId);
  }, [selectedProductId, loadVariants]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const effectiveBase = selectedProduct
    ? Number(selectedProduct.sale_price ?? selectedProduct.base_price)
    : 0;

  const autoLabel = (flavId, szId) => {
    const f = flavours.find((x) => x.id === flavId)?.name;
    const s = sizes.find((x) => x.id === szId)?.name;
    return [f, s].filter(Boolean).join(' · ');
  };

  const handleSaveVariant = async (e) => {
    e.preventDefault();
    const payload = { ...variantForm, product_id: selectedProductId };
    const errs = validateVariant(payload, effectiveBase);
    if (Object.keys(errs).length > 0) {
      setVariantErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveProductVariant(payload, editingVariant?.id);
      toast.success(editingVariant ? 'Variant updated.' : 'Variant assigned to product.');
      setVariantModal(false);
      await loadVariants(selectedProductId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFlavour = async (e) => {
    e.preventDefault();
    if (!flavourForm.name.trim()) {
      toast.error('Flavour name is required.');
      return;
    }
    setSaving(true);
    try {
      await saveFlavour(flavourForm, editingFlavour?.id);
      toast.success(editingFlavour ? 'Flavour updated.' : 'Flavour created.');
      setFlavourModal(false);
      await loadBase();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSize = async (e) => {
    e.preventDefault();
    if (!sizeForm.name.trim()) {
      toast.error('Size name is required.');
      return;
    }
    setSaving(true);
    try {
      await saveSize(sizeForm, editingSize?.id);
      toast.success(editingSize ? 'Size updated.' : 'Size created.');
      setSizeModal(false);
      await loadBase();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setSaving(true);
    try {
      if (deleteConfirm.type === 'variant') {
        await deleteProductVariant(deleteConfirm.item.id);
        await loadVariants(selectedProductId);
      } else if (deleteConfirm.type === 'flavour') {
        await deleteFlavour(deleteConfirm.item.id);
        await loadBase();
      } else if (deleteConfirm.type === 'size') {
        await deleteSize(deleteConfirm.item.id);
        await loadBase();
      }
      toast.success('Deleted successfully.');
      setDeleteConfirm(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading flavours, sizes, and variants..." />;
  if (error) return <ErrorState message={error} onRetry={loadBase} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Flavours, Sizes &amp; Product Variants
          </h2>
          <p className="text-sm text-brand-taupe">
            Manage reusable flavour/size options and assign product-specific variants with price differences.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'variants', label: 'Product Variants' },
            { id: 'flavours', label: `Flavours (${flavours.length})` },
            { id: 'sizes', label: `Sizes (${sizes.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-brand-pinkDeep text-white'
                  : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Product Variants */}
      {tab === 'variants' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <div className="min-w-[260px] flex-1">
              <label htmlFor="var-product" className="mb-1.5 block text-sm font-medium text-brand-chocolate">
                Select Product to Configure Variants
              </label>
              <select
                id="var-product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatINR(p.sale_price ?? p.base_price)})
                  </option>
                ))}
              </select>
            </div>
            <Button
              disabled={!selectedProductId}
              onClick={() => {
                setEditingVariant(null);
                setVariantForm({
                  flavour_id: '',
                  size_id: '',
                  variant_label: '',
                  sku: '',
                  price_difference: '0',
                  is_available: true,
                  display_order: variants.length,
                });
                setVariantErrors({});
                setVariantModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Assign Variant
            </Button>
          </div>

          {variants.length === 0 ? (
            <EmptyState
              icon={Palette}
              title="No variants assigned to this product"
              description="Assign flavours, sizes, and variant price differences specific to this product."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Variant Label</th>
                    <th className="pb-3 pr-4">Flavour</th>
                    <th className="pb-3 pr-4">Size</th>
                    <th className="pb-3 pr-4">Price Diff</th>
                    <th className="pb-3 pr-4">Final Price</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {variants.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                        {v.variant_label}
                        {v.sku && <span className="block font-mono text-xs text-brand-taupe">{v.sku}</span>}
                      </td>
                      <td className="py-3 pr-4">{v.flavours?.name || '—'}</td>
                      <td className="py-3 pr-4">{v.sizes?.name || '—'}</td>
                      <td className="py-3 pr-4">
                        {Number(v.price_difference) >= 0 ? '+' : ''}
                        {formatINR(v.price_difference)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-brand-pinkDeep">
                        {formatINR(effectiveBase + Number(v.price_difference))}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={v.is_available ? 'active' : 'inactive'} label={v.is_available ? 'Available' : 'Unavailable'} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingVariant(v);
                              setVariantForm({
                                flavour_id: v.flavour_id || '',
                                size_id: v.size_id || '',
                                variant_label: v.variant_label,
                                sku: v.sku || '',
                                price_difference: String(v.price_difference),
                                is_available: v.is_available,
                                display_order: v.display_order ?? 0,
                              });
                              setVariantErrors({});
                              setVariantModal(true);
                            }}
                          >
                            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteConfirm({ type: 'variant', item: v })}
                            aria-label={`Delete ${v.variant_label}`}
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
      )}

      {/* Tab 2: Reusable Flavours */}
      {tab === 'flavours' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingFlavour(null);
                setFlavourForm({ name: '', category_scope: 'general', is_active: true });
                setFlavourModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Flavour
            </Button>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Flavour</th>
                  <th className="pb-3 pr-4">Scope</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {flavours.map((f) => (
                  <tr key={f.id}>
                    <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                      <span className="mr-2">{f.name}</span>
                      {f.is_seed_data && <StatusBadge status="seed" />}
                    </td>
                    <td className="py-3 pr-4 capitalize text-brand-charcoal">{f.category_scope.replace('_', ' ')}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={f.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingFlavour(f);
                            setFlavourForm({
                              name: f.name,
                              category_scope: f.category_scope,
                              is_active: f.is_active,
                            });
                            setFlavourModal(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm({ type: 'flavour', item: f })}
                          aria-label={`Delete ${f.name}`}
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
        </div>
      )}

      {/* Tab 3: Reusable Sizes */}
      {tab === 'sizes' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingSize(null);
                setSizeForm({ name: '', display_order: sizes.length + 1, is_active: true });
                setSizeModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Size
            </Button>
          </div>
          <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Order</th>
                  <th className="pb-3 pr-4">Size Name</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {sizes.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4">{s.display_order}</td>
                    <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                      <span className="mr-2 inline-flex items-center gap-1.5">
                        <Ruler className="h-4 w-4 text-brand-pinkDeep" aria-hidden="true" />
                        {s.name}
                      </span>
                      {s.is_seed_data && <StatusBadge status="seed" />}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={s.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingSize(s);
                            setSizeForm({
                              name: s.name,
                              display_order: s.display_order,
                              is_active: s.is_active,
                            });
                            setSizeModal(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm({ type: 'size', item: s })}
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
        </div>
      )}

      {/* Variant Modal */}
      <Modal
        open={variantModal}
        onClose={() => setVariantModal(false)}
        title={editingVariant ? 'Edit Product Variant' : 'Assign Product Variant'}
      >
        <form onSubmit={handleSaveVariant} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vf-flavour" className="mb-1 block text-sm font-medium">Flavour (optional)</label>
              <select
                id="vf-flavour"
                value={variantForm.flavour_id}
                onChange={(e) => {
                  const flavour_id = e.target.value;
                  setVariantForm((p) => ({
                    ...p,
                    flavour_id,
                    variant_label: autoLabel(flavour_id, p.size_id) || p.variant_label,
                  }));
                }}
                className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm"
              >
                <option value="">None</option>
                {flavours.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vf-size" className="mb-1 block text-sm font-medium">Size (optional)</label>
              <select
                id="vf-size"
                value={variantForm.size_id}
                onChange={(e) => {
                  const size_id = e.target.value;
                  setVariantForm((p) => ({
                    ...p,
                    size_id,
                    variant_label: autoLabel(p.flavour_id, size_id) || p.variant_label,
                  }));
                }}
                className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm"
              >
                <option value="">None</option>
                {sizes.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="vf-label" className="mb-1 block text-sm font-medium">Variant Display Label *</label>
            <input
              id="vf-label"
              type="text"
              value={variantForm.variant_label}
              onChange={(e) => setVariantForm((p) => ({ ...p, variant_label: e.target.value }))}
              placeholder="e.g. Chocolate · Family Pack"
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
            {variantErrors.variant_label && (
              <p className="mt-1 text-xs text-brand-error">{variantErrors.variant_label}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vf-diff" className="mb-1 block text-sm font-medium">
                Price Difference (₹)
              </label>
              <input
                id="vf-diff"
                type="number"
                step="0.01"
                value={variantForm.price_difference}
                onChange={(e) => setVariantForm((p) => ({ ...p, price_difference: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              <p className="mt-1 text-xs text-brand-taupe">
                Final Price: {formatINR(effectiveBase + Number(variantForm.price_difference || 0))}
              </p>
              {variantErrors.price_difference && (
                <p className="mt-1 text-xs text-brand-error">{variantErrors.price_difference}</p>
              )}
            </div>
            <div>
              <label htmlFor="vf-sku" className="mb-1 block text-sm font-medium">Variant SKU (optional)</label>
              <input
                id="vf-sku"
                type="text"
                value={variantForm.sku}
                onChange={(e) => setVariantForm((p) => ({ ...p, sku: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={variantForm.is_available}
              onChange={(e) => setVariantForm((p) => ({ ...p, is_available: e.target.checked }))}
            />
            Available for selection
          </label>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setVariantModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Variant</Button>
          </div>
        </form>
      </Modal>

      {/* Flavour Modal */}
      <Modal
        open={flavourModal}
        onClose={() => setFlavourModal(false)}
        title={editingFlavour ? 'Edit Flavour' : 'Add Flavour'}
        size="sm"
      >
        <form onSubmit={handleSaveFlavour} className="space-y-4">
          <div>
            <label htmlFor="fl-name" className="mb-1 block text-sm font-medium">Flavour Name *</label>
            <input
              id="fl-name"
              type="text"
              value={flavourForm.name}
              onChange={(e) => setFlavourForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="fl-scope" className="mb-1 block text-sm font-medium">Category Scope</label>
            <select
              id="fl-scope"
              value={flavourForm.category_scope}
              onChange={(e) => setFlavourForm((p) => ({ ...p, category_scope: e.target.value }))}
              className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm"
            >
              <option value="general">General</option>
              <option value="ice_cream">Ice Cream</option>
              <option value="cake">Cake</option>
              <option value="sundae">Sundae</option>
              <option value="milkshake">Milkshake</option>
              <option value="waffle">Waffle</option>
              <option value="brownie">Brownie</option>
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={flavourForm.is_active}
              onChange={(e) => setFlavourForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setFlavourModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      {/* Size Modal */}
      <Modal
        open={sizeModal}
        onClose={() => setSizeModal(false)}
        title={editingSize ? 'Edit Size' : 'Add Size'}
        size="sm"
      >
        <form onSubmit={handleSaveSize} className="space-y-4">
          <div>
            <label htmlFor="sz-name" className="mb-1 block text-sm font-medium">Size Name *</label>
            <input
              id="sz-name"
              type="text"
              value={sizeForm.name}
              onChange={(e) => setSizeForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="sz-order" className="mb-1 block text-sm font-medium">Display Order</label>
            <input
              id="sz-order"
              type="number"
              value={sizeForm.display_order}
              onChange={(e) => setSizeForm((p) => ({ ...p, display_order: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={sizeForm.is_active}
              onChange={(e) => setSizeForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            Active
          </label>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setSizeModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        loading={saving}
        title="Confirm Deletion"
        confirmLabel="Delete"
        message="Are you sure you want to delete this item? Deletion is blocked if it is linked to existing variants or historical order items."
      />
    </div>
  );
}
