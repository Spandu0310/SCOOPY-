import { useCallback, useEffect, useState } from 'react';
import { Edit2, Image, Plus, Trash2 } from 'lucide-react';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { STORAGE_BUCKETS } from '../../lib/supabase';
import { deleteBanner, listBanners, saveBanner, toggleBannerActive } from '../../services/bannerService';
import { deleteImage, uploadImage } from '../../services/storageService';
import { formatDateTime, toInputDateTime } from '../../utils/formatters';
import { validateBanner } from '../../utils/validators';

const INITIAL_BANNER = {
  title: '',
  subtitle: '',
  description: '',
  image_url: '',
  image_path: '',
  link_url: '',
  placement: 'hero',
  display_order: 0,
  starts_at: '',
  expires_at: '',
  is_active: true,
};

export function BannersPage() {
  const toast = useToast();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_BANNER);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await listBanners();
      setBanners(items);
    } catch (err) {
      setError(err.message || 'Failed to load banners.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleImageUpload = async (file) => {
    const oldPath = form.image_path;
    const { path, publicUrl } = await uploadImage(STORAGE_BUCKETS.BANNER_IMAGES, file, 'banners');
    setForm((p) => ({ ...p, image_url: publicUrl, image_path: path }));
    if (oldPath && oldPath !== path) {
      await deleteImage(STORAGE_BUCKETS.BANNER_IMAGES, oldPath).catch(() => {});
    }
    toast.success('Banner image uploaded.');
  };

  const handleImageRemove = async () => {
    if (form.image_path) {
      await deleteImage(STORAGE_BUCKETS.BANNER_IMAGES, form.image_path).catch(() => {});
    }
    setForm((p) => ({ ...p, image_url: '', image_path: '' }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateBanner(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveBanner(form, editing?.id);
      toast.success(editing ? 'Banner updated.' : 'Banner created.');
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
      await deleteBanner(deleteTarget);
      toast.success('Banner deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading homepage & promotional banners..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Banners &amp; Storefront Content
          </h2>
          <p className="text-sm text-brand-taupe">
            Manage announcement, hero, and promotional banners for the future customer storefront.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm({ ...INITIAL_BANNER, display_order: banners.length + 1 });
            setFormErrors({});
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Banner
        </Button>
      </div>

      {banners.length === 0 ? (
        <EmptyState
          icon={Image}
          title="No banners configured yet"
          description="Create hero, announcement, or promotional strip banners with schedule dates and display order."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {banners.map((b) => (
            <div key={b.id} className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <div className="flex gap-4">
                {b.image_url ? (
                  <img
                    src={b.image_url}
                    alt={b.title}
                    className="h-24 w-32 shrink-0 rounded-xl border border-brand-border object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-32 shrink-0 items-center justify-center rounded-xl bg-brand-paleBlush text-brand-pinkDeep">
                    <Image className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-brand-peach px-2.5 py-0.5 text-[11px] font-semibold capitalize text-brand-chocolate">
                      {b.placement.replace('_', ' ')} · #{b.display_order}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleBannerActive(b.id, !b.is_active);
                        await load();
                      }}
                    >
                      <StatusBadge status={b.is_active ? 'active' : 'inactive'} />
                    </button>
                  </div>
                  <h3 className="mt-1.5 font-heading text-base font-bold text-brand-chocolate">{b.title}</h3>
                  {b.subtitle && <p className="text-xs font-medium text-brand-pinkDeep">{b.subtitle}</p>}
                  <p className="mt-1 text-[11px] text-brand-taupe">
                    {b.starts_at || b.expires_at
                      ? `${formatDateTime(b.starts_at)} → ${formatDateTime(b.expires_at)}`
                      : 'No expiry scheduled'}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2 border-t border-brand-border pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditing(b);
                    setForm({
                      title: b.title,
                      subtitle: b.subtitle || '',
                      description: b.description || '',
                      image_url: b.image_url || '',
                      image_path: b.image_path || '',
                      link_url: b.link_url || '',
                      placement: b.placement,
                      display_order: b.display_order ?? 0,
                      starts_at: toInputDateTime(b.starts_at),
                      expires_at: toInputDateTime(b.expires_at),
                      is_active: b.is_active,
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
                  onClick={() => setDeleteTarget(b)}
                  aria-label={`Delete ${b.title}`}
                >
                  <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Banner: ${editing.title}` : 'Create Banner'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bn-title" className="mb-1 block text-sm font-medium">Title *</label>
              <input
                id="bn-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.title && <p className="mt-1 text-xs text-brand-error">{formErrors.title}</p>}
            </div>
            <div>
              <label htmlFor="bn-place" className="mb-1 block text-sm font-medium">Placement</label>
              <select
                id="bn-place"
                value={form.placement}
                onChange={(e) => setForm((p) => ({ ...p, placement: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="announcement">Announcement Bar</option>
                <option value="hero">Hero Banner</option>
                <option value="promo_strip">Promotional Panel</option>
                <option value="category_feature">Category Feature</option>
                <option value="footer_cta">Final CTA Banner</option>
              </select>
            </div>
            <div>
              <label htmlFor="bn-sub" className="mb-1 block text-sm font-medium">Subtitle</label>
              <input
                id="bn-sub"
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bn-link" className="mb-1 block text-sm font-medium">Optional Link URL</label>
              <input
                id="bn-link"
                type="text"
                value={form.link_url}
                onChange={(e) => setForm((p) => ({ ...p, link_url: e.target.value }))}
                placeholder="/products"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bn-start" className="mb-1 block text-sm font-medium">Start Date</label>
              <input
                id="bn-start"
                type="datetime-local"
                value={form.starts_at}
                onChange={(e) => setForm((p) => ({ ...p, starts_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bn-end" className="mb-1 block text-sm font-medium">End Date</label>
              <input
                id="bn-end"
                type="datetime-local"
                value={form.expires_at}
                onChange={(e) => setForm((p) => ({ ...p, expires_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.expires_at && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.expires_at}</p>
              )}
            </div>
          </div>

          <ImageUploader
            label="Banner Image (Bucket: banner-images)"
            imageUrl={form.image_url}
            onUpload={handleImageUpload}
            onRemove={handleImageRemove}
          />

          <div>
            <label htmlFor="bn-desc" className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              id="bn-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 items-center">
            <div>
              <label htmlFor="bn-ord" className="mb-1 block text-sm font-medium">Display Order</label>
              <input
                id="bn-ord"
                type="number"
                value={form.display_order}
                onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 pt-5 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Banner is Active
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Banner</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Banner"
        confirmLabel="Delete"
        message={`Delete banner "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
