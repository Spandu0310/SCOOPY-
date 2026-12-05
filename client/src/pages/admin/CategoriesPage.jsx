import { useCallback, useEffect, useState } from 'react';
import { Edit2, FolderTree, Plus, Trash2 } from 'lucide-react';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { STORAGE_BUCKETS } from '../../lib/supabase';
import {
  deleteCategory,
  listCategories,
  saveCategory,
  toggleCategoryActive,
} from '../../services/categoryService';
import { deleteImage, uploadImage } from '../../services/storageService';
import { slugify } from '../../utils/formatters';
import { validateCategory } from '../../utils/validators';

const INITIAL_FORM = {
  parent_id: '',
  name: '',
  slug: '',
  description: '',
  image_url: '',
  image_path: '',
  display_order: 0,
  is_active: true,
};

export function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await listCategories();
      setCategories(items);
    } catch (err) {
      setError(err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const parentMap = new Map(categories.map((c) => [c.id, c.name]));

  const openCreate = () => {
    setEditing(null);
    setForm({ ...INITIAL_FORM, display_order: categories.length + 1 });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      parent_id: cat.parent_id || '',
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image_url: cat.image_url || '',
      image_path: cat.image_path || '',
      display_order: cat.display_order ?? 0,
      is_active: cat.is_active,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleImageUpload = async (file) => {
    const oldPath = form.image_path;
    const { path, publicUrl } = await uploadImage(STORAGE_BUCKETS.CATEGORY_IMAGES, file, 'categories');
    setForm((prev) => ({ ...prev, image_url: publicUrl, image_path: path }));
    if (oldPath && oldPath !== path) {
      await deleteImage(STORAGE_BUCKETS.CATEGORY_IMAGES, oldPath).catch(() => {});
    }
    toast.success('Category image uploaded.');
  };

  const handleImageRemove = async () => {
    if (form.image_path) {
      await deleteImage(STORAGE_BUCKETS.CATEGORY_IMAGES, form.image_path).catch(() => {});
    }
    setForm((prev) => ({ ...prev, image_url: '', image_path: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateCategory(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      await saveCategory(form, editing?.id);
      toast.success(editing ? 'Category updated.' : 'Category created.');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (cat) => {
    try {
      await toggleCategoryActive(cat.id, !cat.is_active);
      toast.success(`Category ${!cat.is_active ? 'activated' : 'deactivated'}.`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget);
      toast.success('Category deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Categories &amp; Subcategories
          </h2>
          <p className="text-sm text-brand-taupe">
            Manage Scoopy Bliss dessert categories, subcategories, images, display order, and active status.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Category / Subcategory
        </Button>
      </div>

      {loading ? (
        <LoadingState message="Loading categories..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first dessert category to start organizing products."
          action={<Button onClick={openCreate}>Add Category</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-cream/70 text-xs uppercase text-brand-taupe">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Parent</th>
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-brand-paleBlush/20">
                    <td className="px-5 py-3.5 font-semibold text-brand-chocolate">{cat.display_order}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {cat.image_url ? (
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            className="h-11 w-11 rounded-xl border border-brand-border object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-paleBlush text-brand-pinkDeep">
                            <FolderTree className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-brand-chocolate">{cat.name}</span>
                            {cat.is_seed_data && <StatusBadge status="seed" />}
                          </div>
                          {cat.description && (
                            <p className="max-w-xs truncate text-xs text-brand-taupe">{cat.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-brand-charcoal">
                      {cat.parent_id ? (
                        <span className="rounded-full bg-brand-peach px-2.5 py-0.5 font-semibold text-brand-chocolate">
                          Sub of {parentMap.get(cat.parent_id) || 'Parent'}
                        </span>
                      ) : (
                        'Top-level'
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-brand-charcoal">{cat.slug}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggle(cat)}
                        className="rounded-full focus-visible:outline-none"
                        title="Toggle active status"
                      >
                        <StatusBadge status={cat.is_active ? 'active' : 'inactive'} />
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(cat)}>
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Delete ${cat.name}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Category: ${editing.name}` : 'Create Category / Subcategory'}
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="cat-parent" className="mb-1 block text-sm font-medium text-brand-chocolate">
              Parent Category (leave blank for top-level)
            </label>
            <select
              id="cat-parent"
              value={form.parent_id}
              onChange={(e) => setForm((p) => ({ ...p, parent_id: e.target.value }))}
              className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
            >
              <option value="">None (Top-level category)</option>
              {categories
                .filter((c) => !c.parent_id && c.id !== editing?.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-name" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Name *
              </label>
              <input
                id="cat-name"
                type="text"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    name,
                    slug: editing ? prev.slug : slugify(name),
                  }));
                }}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.name && <p className="mt-1 text-xs text-brand-error">{formErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="cat-slug" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Slug *
              </label>
              <input
                id="cat-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.slug && <p className="mt-1 text-xs text-brand-error">{formErrors.slug}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="cat-desc" className="mb-1 block text-sm font-medium text-brand-chocolate">
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
            />
          </div>

          <ImageUploader
            label="Category Image"
            imageUrl={form.image_url}
            onUpload={handleImageUpload}
            onRemove={handleImageRemove}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-order" className="mb-1 block text-sm font-medium text-brand-chocolate">
                Display Order
              </label>
              <input
                id="cat-order"
                type="number"
                value={form.display_order}
                onChange={(e) => setForm((prev) => ({ ...prev, display_order: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
              {formErrors.display_order && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.display_order}</p>
              )}
            </div>

            <div className="flex items-center pt-6">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-brand-chocolate">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-brand-border text-brand-pinkDeep focus:ring-brand-pinkDeep"
                />
                Category is Active
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Category"
        confirmLabel="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Deletion will be blocked if products or subcategories reference it.`}
      />
    </div>
  );
}
