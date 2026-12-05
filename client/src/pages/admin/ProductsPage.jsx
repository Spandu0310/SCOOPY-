import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Edit2, Eye, ImagePlus, Package, Plus, Search, Star, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  listActiveMainCategories,
  listActiveSubcategories,
  listCategories,
} from '../../services/categoryService';
import {
  addProductImage,
  deleteProduct,
  listProducts,
  removeProductImage,
  saveProduct,
  setPrimaryProductImage,
  toggleProductActive,
  updateProductImageOrders,
} from '../../services/productService';
import { listTaxRules } from '../../services/taxService';
import { formatDateTime, formatINR, slugify } from '../../utils/formatters';
import { validateImageFile, validateProduct } from '../../utils/validators';

const INITIAL_FORM = {
  category_id: '',
  subcategory_id: '',
  tax_rule_id: '',
  name: '',
  slug: '',
  sku: '',
  description: '',
  mrp: '',
  base_price: '',
  sale_price: '',
  stock_quantity: '10',
  min_stock_level: '5',
  availability_status: 'in_stock',
  is_active: true,
  is_featured: false,
};

export function ProductsPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [mainCategories, setMainCategories] = useState([]);
  const [subcategoryOptions, setSubcategoryOptions] = useState([]);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  const [taxRules, setTaxRules] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const [detailProduct, setDetailProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const [allCats, activeMains, taxes] = await Promise.all([
        listCategories(),
        listActiveMainCategories(),
        listTaxRules(),
      ]);
      setCategories(allCats);
      setMainCategories(activeMains);
      setTaxRules(taxes);
    } catch (err) {
      toast.error(err.message || 'Failed to load categories and tax rules.');
    }
  }, [toast]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listProducts({
        search: debouncedSearch,
        categoryId: categoryFilter,
        status: statusFilter,
        page,
        pageSize,
      });
      setProducts(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, page]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const fetchSubcategoriesFor = useCallback(
    async (parentId) => {
      if (!parentId) {
        setSubcategoryOptions([]);
        return [];
      }
      setLoadingSubcategories(true);
      try {
        const subs = await listActiveSubcategories(parentId);
        setSubcategoryOptions(subs);
        return subs;
      } catch (err) {
        toast.error(err.message || 'Failed to load subcategories.');
        setSubcategoryOptions([]);
        return [];
      } finally {
        setLoadingSubcategories(false);
      }
    },
    [toast]
  );

  const handleCategoryChange = async (newCategoryId) => {
    setForm((p) => ({ ...p, category_id: newCategoryId, subcategory_id: '' }));
    setFormErrors((prev) => ({ ...prev, category_id: undefined, subcategory_id: undefined }));
    await fetchSubcategoriesFor(newCategoryId);
  };

  const openCreate = async () => {
    await loadMeta();
    setEditing(null);
    setForm(INITIAL_FORM);
    setSubcategoryOptions([]);
    setFormErrors({});
    setFormModalOpen(true);
  };

  const openEdit = async (prod) => {
    await loadMeta();
    setEditing(prod);
    setForm({
      category_id: prod.category_id,
      subcategory_id: prod.subcategory_id || '',
      tax_rule_id: prod.tax_rule_id || '',
      name: prod.name,
      slug: prod.slug,
      sku: prod.sku || '',
      description: prod.description || '',
      mrp: prod.mrp ?? prod.base_price ?? '',
      base_price: prod.base_price,
      sale_price: prod.sale_price ?? '',
      stock_quantity: String(prod.stock_quantity ?? 0),
      min_stock_level: String(prod.min_stock_level ?? 5),
      availability_status: prod.availability_status,
      is_active: prod.is_active,
      is_featured: prod.is_featured,
    });
    setFormErrors({});
    setFormModalOpen(true);
    await fetchSubcategoriesFor(prod.category_id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const errs = validateProduct(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveProduct(form, editing?.id);
      toast.success(editing ? 'Product updated.' : 'Product created. You can now upload images.');
      if (!editing) {
        setEditing({ ...saved, product_images: [] });
      } else {
        setFormModalOpen(false);
      }
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const fileErr = validateImageFile(file);
    if (fileErr) {
      toast.error(fileErr);
      return;
    }

    setUploadingImg(true);
    try {
      const currentImages = editing.product_images || [];
      const created = await addProductImage(editing.id, file, {
        altText: editing.name,
        isPrimary: currentImages.length === 0,
        displayOrder: currentImages.length,
      });
      setEditing((prev) => ({
        ...prev,
        product_images: [...(prev.product_images || []), created],
      }));
      toast.success('Product image uploaded.');
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleMoveImage = async (index, direction) => {
    if (!editing) return;
    const imgs = [...(editing.product_images || [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= imgs.length) return;
    const [moved] = imgs.splice(index, 1);
    imgs.splice(targetIndex, 0, moved);
    setEditing((prev) => ({ ...prev, product_images: imgs }));
    try {
      await updateProductImageOrders(imgs);
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSetPrimary = async (imgId) => {
    if (!editing) return;
    try {
      await setPrimaryProductImage(editing.id, imgId);
      setEditing((prev) => ({
        ...prev,
        product_images: (prev.product_images || []).map((im) => ({
          ...im,
          is_primary: im.id === imgId,
        })),
      }));
      toast.success('Primary image updated.');
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveImage = async (img) => {
    try {
      await removeProductImage(img);
      setEditing((prev) => ({
        ...prev,
        product_images: (prev.product_images || []).filter((im) => im.id !== img.id),
      }));
      toast.success('Image removed.');
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (prod) => {
    try {
      await toggleProductActive(prod.id, !prod.is_active);
      toast.success(`Product ${!prod.is_active ? 'activated' : 'deactivated'}.`);
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget);
      toast.success('Product deleted.');
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const getPrimaryImage = (prod) => {
    const imgs = prod.product_images || [];
    return imgs.find((i) => i.is_primary) || imgs[0] || null;
  };

  const previewMrp = Number(form.mrp || form.base_price || 0);
  const previewSell = Number(form.sale_price !== '' ? form.sale_price : form.base_price || 0);
  const previewDiscount = previewMrp > previewSell ? previewMrp - previewSell : 0;
  const previewDiscountPct = previewMrp > 0 ? Math.round((previewDiscount / previewMrp) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Product Catalogue</h2>
          <p className="text-sm text-brand-taupe">
            Create, edit, price (MRP/selling/discount), manage stock, and upload multiple images.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Product
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-3">
        <div className="relative">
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
            placeholder="Search by product name or SKU..."
            aria-label="Search products"
            className="w-full rounded-xl border border-brand-border py-2 pl-10 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.parent_id ? `↳ ${c.name}` : c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm focus:border-brand-pinkDeep focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="discontinued">Discontinued</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products match your filters"
          description="Try clearing search filters or add a new dessert product."
          action={<Button onClick={openCreate}>Add Product</Button>}
        />
      ) : (
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Product</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Pricing</th>
                  <th className="pb-3 pr-4">Stock</th>
                  <th className="pb-3 pr-4">Visibility</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {products.map((prod) => {
                  const thumb = getPrimaryImage(prod);
                  return (
                    <tr key={prod.id} className="hover:bg-brand-paleBlush/20">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb.image_url}
                              alt={thumb.alt_text || prod.name}
                              className="h-12 w-12 shrink-0 rounded-xl border border-brand-border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-paleBlush text-brand-pinkDeep">
                              <Package className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-brand-chocolate">{prod.name}</span>
                              {prod.is_featured && (
                                <Star className="h-3.5 w-3.5 fill-brand-pink text-brand-pink" aria-label="Featured" />
                              )}
                              {prod.is_seed_data && <StatusBadge status="seed" />}
                            </div>
                            <p className="text-xs text-brand-taupe">
                              SKU: {prod.sku || '—'} · /{prod.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-brand-charcoal">
                        <div>{prod.categories?.name || '—'}</div>
                        {prod.subcategories?.name && (
                          <div className="text-xs text-brand-taupe">↳ {prod.subcategories.name}</div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        {prod.sale_price !== null ? (
                          <div>
                            <span className="font-semibold text-brand-pinkDeep">
                              {formatINR(prod.sale_price)}
                            </span>{' '}
                            <span className="text-xs text-brand-taupe line-through">
                              {formatINR(prod.mrp ?? prod.base_price)}
                            </span>
                            {Number(prod.discount_percent) > 0 && (
                              <span className="ml-1 text-[11px] font-semibold text-brand-success">
                                ({prod.discount_percent}% off)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="font-semibold text-brand-chocolate">
                            {formatINR(prod.base_price)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="mb-1 text-xs font-semibold">{prod.stock_quantity ?? 0} units</div>
                        <StatusBadge status={prod.availability_status} />
                      </td>
                      <td className="py-3.5 pr-4">
                        <button type="button" onClick={() => handleToggleActive(prod)}>
                          <StatusBadge status={prod.is_active ? 'active' : 'inactive'} />
                        </button>
                      </td>
                      <td className="py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailProduct(prod)}
                            aria-label={`View ${prod.name}`}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => openEdit(prod)}>
                            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(prod)}
                            aria-label={`Delete ${prod.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
      )}

      {/* Create / Edit Product Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editing ? `Edit Product: ${editing.name}` : 'Create Product'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-name" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((p) => ({ ...p, name, slug: editing ? p.slug : slugify(name) }));
                }}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.name && <p className="mt-1 text-xs text-brand-error">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="prod-slug" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Slug *
              </label>
              <input
                id="prod-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.slug && <p className="mt-1 text-xs text-brand-error">{formErrors.slug}</p>}
            </div>

            <div>
              <label htmlFor="prod-cat" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Category *
              </label>
              <select
                id="prod-cat"
                value={form.category_id}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              >
                <option value="">Select main category...</option>
                {mainCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                {editing &&
                  form.category_id &&
                  !mainCategories.some((c) => c.id === form.category_id) && (
                    <option value={form.category_id}>
                      {editing.categories?.name || 'Saved Category'} (Inactive)
                    </option>
                  )}
              </select>
              {formErrors.category_id && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.category_id}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-subcat" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Subcategory (optional)
              </label>
              <select
                id="prod-subcat"
                disabled={!form.category_id || loadingSubcategories}
                value={form.subcategory_id}
                onChange={(e) => setForm((p) => ({ ...p, subcategory_id: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none disabled:cursor-not-allowed disabled:bg-brand-cream/70 disabled:text-brand-taupe"
              >
                <option value="">
                  {!form.category_id
                    ? 'Select a main category first'
                    : loadingSubcategories
                      ? 'Loading subcategories...'
                      : subcategoryOptions.length === 0
                        ? 'No active subcategories (optional)'
                        : 'Optional — select subcategory...'}
                </option>
                {subcategoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                {editing &&
                  form.subcategory_id &&
                  !subcategoryOptions.some((c) => c.id === form.subcategory_id) && (
                    <option value={form.subcategory_id}>
                      {editing.subcategories?.name || 'Saved Subcategory'} (Inactive)
                    </option>
                  )}
              </select>
              {formErrors.subcategory_id && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.subcategory_id}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-sku" className="mb-1 block text-sm font-medium text-brand-chocolate">
                SKU (optional, unique)
              </label>
              <input
                id="prod-sku"
                type="text"
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                placeholder="e.g. SB-IC-001"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prod-tax" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Tax / GST Rule (optional)
              </label>
              <select
                id="prod-tax"
                value={form.tax_rule_id}
                onChange={(e) => setForm((p) => ({ ...p, tax_rule_id: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              >
                <option value="">Not assigned</option>
                {taxRules.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prod-mrp" className="mb-1 block text-sm font-medium text-brand-chocolate">
                MRP (₹)
              </label>
              <input
                id="prod-mrp"
                type="number"
                step="0.01"
                min="0"
                value={form.mrp}
                onChange={(e) => setForm((p) => ({ ...p, mrp: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.mrp && <p className="mt-1 text-xs text-brand-error">{formErrors.mrp}</p>}
            </div>

            <div>
              <label htmlFor="prod-base" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Base Price (₹) *
              </label>
              <input
                id="prod-base"
                type="number"
                step="0.01"
                min="0"
                value={form.base_price}
                onChange={(e) => setForm((p) => ({ ...p, base_price: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.base_price && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.base_price}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-sale" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Selling / Sale Price (₹, optional)
              </label>
              <input
                id="prod-sale"
                type="number"
                step="0.01"
                min="0"
                value={form.sale_price}
                onChange={(e) => setForm((p) => ({ ...p, sale_price: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              <p className="mt-1 text-xs text-brand-taupe">
                Computed discount: {formatINR(previewDiscount)} ({previewDiscountPct}%)
              </p>
              {formErrors.sale_price && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.sale_price}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-avail" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Availability Status
              </label>
              <select
                id="prod-avail"
                value={form.availability_status}
                onChange={(e) => setForm((p) => ({ ...p, availability_status: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              >
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
                <option value="discontinued">Discontinued</option>
              </select>
            </div>

            <div>
              <label htmlFor="prod-stock" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Stock Quantity
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                value={form.stock_quantity}
                onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.stock_quantity && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.stock_quantity}</p>
              )}
            </div>

            <div>
              <label htmlFor="prod-min-stock" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Min Stock Level
              </label>
              <input
                id="prod-min-stock"
                type="number"
                min="0"
                value={form.min_stock_level}
                onChange={(e) => setForm((p) => ({ ...p, min_stock_level: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.min_stock_level && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.min_stock_level}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-brand-chocolate">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                className="h-4 w-4 rounded border-brand-border"
              />
              Active
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-brand-chocolate">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                className="h-4 w-4 rounded border-brand-border"
              />
              Featured
            </label>
          </div>

          <div>
            <label htmlFor="prod-desc" className="mb-1 block text-sm font-medium text-brand-chocolate">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
            />
          </div>

          {editing && (
            <div className="rounded-xl border border-brand-border bg-brand-cream/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-sm font-bold text-brand-chocolate">Product Images</h3>
                  <p className="text-xs text-brand-taupe">JPEG, PNG, or WebP up to 5 MB. Reorder or set primary.</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand-border bg-white px-3 py-2 text-xs font-semibold text-brand-chocolate hover:bg-brand-paleBlush">
                  <ImagePlus className="h-4 w-4 text-brand-pinkDeep" aria-hidden="true" />
                  {uploadingImg ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingImg}
                    onChange={handleUploadImage}
                    className="sr-only"
                  />
                </label>
              </div>

              {(editing.product_images || []).length === 0 ? (
                <p className="mt-3 text-xs text-brand-taupe">No images uploaded yet for this product.</p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(editing.product_images || []).map((img, idx) => (
                    <div key={img.id} className="rounded-xl border border-brand-border bg-white p-2 text-xs">
                      <img
                        src={img.image_url}
                        alt={img.alt_text || editing.name}
                        className="h-24 w-full rounded-lg object-cover"
                      />
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(img.id)}
                          className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                            img.is_primary
                              ? 'bg-brand-lightPink text-brand-chocolate'
                              : 'text-brand-pinkDeep hover:underline'
                          }`}
                        >
                          {img.is_primary ? 'Primary' : 'Primary'}
                        </button>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, -1)}
                            className="rounded p-1 hover:bg-brand-paleBlush disabled:opacity-30"
                            aria-label="Move image left"
                          >
                            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === (editing.product_images || []).length - 1}
                            onClick={() => handleMoveImage(idx, 1)}
                            className="rounded p-1 hover:bg-brand-paleBlush disabled:opacity-30"
                            aria-label="Move image right"
                          >
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(img)}
                            className="rounded p-1 text-brand-error hover:bg-[#FFF5F5]"
                            aria-label="Remove product image"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Close
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.name || 'Product Details'}
      >
        {detailProduct && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={detailProduct.is_active ? 'active' : 'inactive'} />
              <StatusBadge status={detailProduct.availability_status} />
              {detailProduct.is_seed_data && <StatusBadge status="seed" />}
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-brand-cream/60 p-4">
              <div>
                <p className="text-xs text-brand-taupe">Category / Subcategory</p>
                <p className="font-semibold">
                  {detailProduct.categories?.name || '—'}
                  {detailProduct.subcategories?.name ? ` → ${detailProduct.subcategories.name}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-taupe">SKU</p>
                <p className="font-mono font-semibold">{detailProduct.sku || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-brand-taupe">MRP / Base / Sale</p>
                <p className="font-semibold">
                  {formatINR(detailProduct.mrp ?? detailProduct.base_price)} / {formatINR(detailProduct.base_price)} /{' '}
                  {detailProduct.sale_price !== null ? formatINR(detailProduct.sale_price) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-taupe">Stock / Min Level</p>
                <p className="font-semibold">
                  {detailProduct.stock_quantity ?? 0} / {detailProduct.min_stock_level ?? 5}
                </p>
              </div>
              <div>
                <p className="text-xs text-brand-taupe">Created</p>
                <p className="text-xs">{formatDateTime(detailProduct.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-brand-taupe">Updated</p>
                <p className="text-xs">{formatDateTime(detailProduct.updated_at)}</p>
              </div>
            </div>
            {detailProduct.description && (
              <div>
                <p className="text-xs font-semibold uppercase text-brand-taupe">Description</p>
                <p className="mt-1 text-brand-charcoal">{detailProduct.description}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Product"
        confirmLabel="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Products linked to historical orders cannot be deleted.`}
      />
    </div>
  );
}
