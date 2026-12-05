import { useCallback, useEffect, useState } from 'react';
import { Edit2, Megaphone, Plus, Tag, Trash2 } from 'lucide-react';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { STORAGE_BUCKETS } from '../../lib/supabase';
import {
  deleteCoupon,
  deletePromotion,
  listCoupons,
  listPromotions,
  saveCoupon,
  savePromotion,
  toggleCouponActive,
  togglePromotionActive,
} from '../../services/offerService';
import { deleteImage, uploadImage } from '../../services/storageService';
import { formatDateTime, formatINR, toInputDateTime } from '../../utils/formatters';
import { validateCoupon } from '../../utils/validators';

const INITIAL_COUPON = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  max_discount_amount: '',
  min_order_amount: '0',
  starts_at: '',
  expires_at: '',
  usage_limit: '',
  is_active: true,
};

const INITIAL_PROMO = {
  title: '',
  promotion_type: 'banner',
  description: '',
  badge_text: '',
  discount_summary: '',
  image_url: '',
  image_path: '',
  starts_at: '',
  expires_at: '',
  display_order: 0,
  is_active: true,
};

export function OffersCouponsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('coupons');
  const [coupons, setCoupons] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [couponModal, setCouponModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponForm, setCouponForm] = useState(INITIAL_COUPON);
  const [couponErrors, setCouponErrors] = useState({});

  const [promoModal, setPromoModal] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [promoForm, setPromoForm] = useState(INITIAL_PROMO);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [c, p] = await Promise.all([listCoupons(), listPromotions()]);
      setCoupons(c);
      setPromotions(p);
    } catch (err) {
      setError(err.message || 'Failed to load offers and coupons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    const errs = validateCoupon(couponForm);
    if (Object.keys(errs).length > 0) {
      setCouponErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await saveCoupon(couponForm, editingCoupon?.id);
      toast.success(editingCoupon ? 'Coupon updated.' : 'Coupon created.');
      setCouponModal(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePromo = async (e) => {
    e.preventDefault();
    if (!promoForm.title.trim()) {
      toast.error('Promotion title is required.');
      return;
    }
    if (promoForm.starts_at && promoForm.expires_at && new Date(promoForm.expires_at) <= new Date(promoForm.starts_at)) {
      toast.error('Expiry date must be after start date.');
      return;
    }
    setSaving(true);
    try {
      await savePromotion(promoForm, editingPromo?.id);
      toast.success(editingPromo ? 'Promotion updated.' : 'Promotion created.');
      setPromoModal(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePromoImageUpload = async (file) => {
    const oldPath = promoForm.image_path;
    const { path, publicUrl } = await uploadImage(STORAGE_BUCKETS.PROMOTIONAL_IMAGES, file, 'promos');
    setPromoForm((p) => ({ ...p, image_url: publicUrl, image_path: path }));
    if (oldPath && oldPath !== path) {
      await deleteImage(STORAGE_BUCKETS.PROMOTIONAL_IMAGES, oldPath).catch(() => {});
    }
    toast.success('Promotional image uploaded.');
  };

  const handlePromoImageRemove = async () => {
    if (promoForm.image_path) {
      await deleteImage(STORAGE_BUCKETS.PROMOTIONAL_IMAGES, promoForm.image_path).catch(() => {});
    }
    setPromoForm((p) => ({ ...p, image_url: '', image_path: '' }));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.type === 'coupon') {
        await deleteCoupon(deleteTarget.item);
      } else {
        await deletePromotion(deleteTarget.item);
      }
      toast.success('Deleted successfully.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading offers and coupons..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">Offers &amp; Coupons</h2>
          <p className="text-sm text-brand-taupe">
            Manage discount coupon codes, promotional banners, and combo offers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('coupons')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'coupons'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Coupons ({coupons.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('promotions')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'promotions'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Promotions &amp; Combos ({promotions.length})
          </button>
        </div>
      </div>

      {tab === 'coupons' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingCoupon(null);
                setCouponForm(INITIAL_COUPON);
                setCouponErrors({});
                setCouponModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Coupon
            </Button>
          </div>

          {coupons.length === 0 ? (
            <EmptyState
              icon={Tag}
              title="No coupons created yet"
              description="Add percentage or fixed-amount coupon codes with minimum order and validity controls."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Code</th>
                    <th className="pb-3 pr-4">Discount</th>
                    <th className="pb-3 pr-4">Min Order</th>
                    <th className="pb-3 pr-4">Usage</th>
                    <th className="pb-3 pr-4">Validity</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-mono font-bold text-brand-pinkDeep">
                        {c.code}
                        {c.description && <p className="font-sans text-xs font-normal text-brand-taupe">{c.description}</p>}
                      </td>
                      <td className="py-3 pr-4 font-semibold">
                        {c.discount_type === 'percentage'
                          ? `${c.discount_value}%`
                          : formatINR(c.discount_value)}
                      </td>
                      <td className="py-3 pr-4">{formatINR(c.min_order_amount)}</td>
                      <td className="py-3 pr-4 text-xs">
                        {c.used_count} / {c.usage_limit ?? '∞'}
                      </td>
                      <td className="py-3 pr-4 text-xs text-brand-taupe">
                        <div>Start: {formatDateTime(c.starts_at)}</div>
                        <div>End: {formatDateTime(c.expires_at)}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleCouponActive(c.id, !c.is_active);
                            await load();
                          }}
                        >
                          <StatusBadge status={c.is_active ? 'active' : 'inactive'} />
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingCoupon(c);
                              setCouponForm({
                                code: c.code,
                                description: c.description || '',
                                discount_type: c.discount_type,
                                discount_value: String(c.discount_value),
                                max_discount_amount: c.max_discount_amount ?? '',
                                min_order_amount: String(c.min_order_amount),
                                starts_at: toInputDateTime(c.starts_at),
                                expires_at: toInputDateTime(c.expires_at),
                                usage_limit: c.usage_limit ?? '',
                                is_active: c.is_active,
                              });
                              setCouponErrors({});
                              setCouponModal(true);
                            }}
                          >
                            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget({ type: 'coupon', item: c })}
                            aria-label={`Delete ${c.code}`}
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
              onClick={() => {
                setEditingPromo(null);
                setPromoForm({ ...INITIAL_PROMO, display_order: promotions.length + 1 });
                setPromoModal(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Promotion
            </Button>
          </div>

          {promotions.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No promotional banners or combo offers yet"
              description="Add promotional banners, seasonal campaigns, or combo offers."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {promotions.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-card"
                >
                  <div className="flex gap-4">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.title}
                        className="h-20 w-28 shrink-0 rounded-xl border border-brand-border object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl bg-brand-paleBlush text-brand-pinkDeep">
                        <Megaphone className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-brand-peach px-2.5 py-0.5 text-[11px] font-semibold capitalize text-brand-chocolate">
                          {p.promotion_type.replace('_', ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await togglePromotionActive(p.id, !p.is_active);
                            await load();
                          }}
                        >
                          <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
                        </button>
                      </div>
                      <h3 className="mt-1.5 font-heading text-base font-bold text-brand-chocolate">
                        {p.title}
                      </h3>
                      {p.discount_summary && (
                        <p className="text-xs font-semibold text-brand-pinkDeep">{p.discount_summary}</p>
                      )}
                      {p.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-brand-taupe">{p.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2 border-t border-brand-border pt-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingPromo(p);
                        setPromoForm({
                          title: p.title,
                          promotion_type: p.promotion_type,
                          description: p.description || '',
                          badge_text: p.badge_text || '',
                          discount_summary: p.discount_summary || '',
                          image_url: p.image_url || '',
                          image_path: p.image_path || '',
                          starts_at: toInputDateTime(p.starts_at),
                          expires_at: toInputDateTime(p.expires_at),
                          display_order: p.display_order ?? 0,
                          is_active: p.is_active,
                        });
                        setPromoModal(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget({ type: 'promotion', item: p })}
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Coupon Modal */}
      <Modal
        open={couponModal}
        onClose={() => setCouponModal(false)}
        title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Coupon'}
      >
        <form onSubmit={handleSaveCoupon} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cp-code" className="mb-1 block text-sm font-medium">Coupon Code *</label>
              <input
                id="cp-code"
                type="text"
                value={couponForm.code}
                onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="e.g. SCOOP10"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm uppercase"
              />
              {couponErrors.code && <p className="mt-1 text-xs text-brand-error">{couponErrors.code}</p>}
            </div>
            <div>
              <label htmlFor="cp-type" className="mb-1 block text-sm font-medium">Discount Type</label>
              <select
                id="cp-type"
                value={couponForm.discount_type}
                onChange={(e) => setCouponForm((p) => ({ ...p, discount_type: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label htmlFor="cp-val" className="mb-1 block text-sm font-medium">
                Discount Value ({couponForm.discount_type === 'percentage' ? '%' : '₹'}) *
              </label>
              <input
                id="cp-val"
                type="number"
                step="0.01"
                min="0"
                value={couponForm.discount_value}
                onChange={(e) => setCouponForm((p) => ({ ...p, discount_value: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {couponErrors.discount_value && (
                <p className="mt-1 text-xs text-brand-error">{couponErrors.discount_value}</p>
              )}
            </div>
            <div>
              <label htmlFor="cp-max" className="mb-1 block text-sm font-medium">Max Discount Cap (₹, optional)</label>
              <input
                id="cp-max"
                type="number"
                step="0.01"
                min="0"
                value={couponForm.max_discount_amount}
                onChange={(e) => setCouponForm((p) => ({ ...p, max_discount_amount: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {couponErrors.max_discount_amount && (
                <p className="mt-1 text-xs text-brand-error">{couponErrors.max_discount_amount}</p>
              )}
            </div>
            <div>
              <label htmlFor="cp-min" className="mb-1 block text-sm font-medium">Minimum Order (₹)</label>
              <input
                id="cp-min"
                type="number"
                step="0.01"
                min="0"
                value={couponForm.min_order_amount}
                onChange={(e) => setCouponForm((p) => ({ ...p, min_order_amount: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {couponErrors.min_order_amount && (
                <p className="mt-1 text-xs text-brand-error">{couponErrors.min_order_amount}</p>
              )}
            </div>
            <div>
              <label htmlFor="cp-start" className="mb-1 block text-sm font-medium">Starts At</label>
              <input
                id="cp-start"
                type="datetime-local"
                value={couponForm.starts_at}
                onChange={(e) => setCouponForm((p) => ({ ...p, starts_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cp-end" className="mb-1 block text-sm font-medium">Expires At</label>
              <input
                id="cp-end"
                type="datetime-local"
                value={couponForm.expires_at}
                onChange={(e) => setCouponForm((p) => ({ ...p, expires_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {couponErrors.expires_at && (
                <p className="mt-1 text-xs text-brand-error">{couponErrors.expires_at}</p>
              )}
            </div>
            <div>
              <label htmlFor="cp-limit" className="mb-1 block text-sm font-medium">Usage Limit (optional)</label>
              <input
                id="cp-limit"
                type="number"
                min="1"
                value={couponForm.usage_limit}
                onChange={(e) => setCouponForm((p) => ({ ...p, usage_limit: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {couponErrors.usage_limit && (
                <p className="mt-1 text-xs text-brand-error">{couponErrors.usage_limit}</p>
              )}
            </div>
            <div className="flex items-center pt-6">
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={couponForm.is_active}
                  onChange={(e) => setCouponForm((p) => ({ ...p, is_active: e.target.checked }))}
                />
                Active
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="cp-desc" className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              id="cp-desc"
              rows={2}
              value={couponForm.description}
              onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setCouponModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Coupon</Button>
          </div>
        </form>
      </Modal>

      {/* Promotion Modal */}
      <Modal
        open={promoModal}
        onClose={() => setPromoModal(false)}
        title={editingPromo ? 'Edit Promotion' : 'Create Promotion'}
      >
        <form onSubmit={handleSavePromo} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pr-title" className="mb-1 block text-sm font-medium">Title *</label>
              <input
                id="pr-title"
                type="text"
                value={promoForm.title}
                onChange={(e) => setPromoForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-type" className="mb-1 block text-sm font-medium">Type</label>
              <select
                id="pr-type"
                value={promoForm.promotion_type}
                onChange={(e) => setPromoForm((p) => ({ ...p, promotion_type: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="banner">Promotional Banner</option>
                <option value="combo_offer">Combo Offer</option>
                <option value="seasonal">Seasonal Offer</option>
                <option value="bogo">Buy One Get One (BOGO)</option>
              </select>
            </div>
            <div>
              <label htmlFor="pr-badge" className="mb-1 block text-sm font-medium">Badge Text</label>
              <input
                id="pr-badge"
                type="text"
                value={promoForm.badge_text}
                onChange={(e) => setPromoForm((p) => ({ ...p, badge_text: e.target.value }))}
                placeholder="e.g. Weekend Special"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-sum" className="mb-1 block text-sm font-medium">Offer Summary</label>
              <input
                id="pr-sum"
                type="text"
                value={promoForm.discount_summary}
                onChange={(e) => setPromoForm((p) => ({ ...p, discount_summary: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-start" className="mb-1 block text-sm font-medium">Starts At</label>
              <input
                id="pr-start"
                type="datetime-local"
                value={promoForm.starts_at}
                onChange={(e) => setPromoForm((p) => ({ ...p, starts_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pr-end" className="mb-1 block text-sm font-medium">Expires At</label>
              <input
                id="pr-end"
                type="datetime-local"
                value={promoForm.expires_at}
                onChange={(e) => setPromoForm((p) => ({ ...p, expires_at: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <ImageUploader
            label="Promotional Image"
            imageUrl={promoForm.image_url}
            onUpload={handlePromoImageUpload}
            onRemove={handlePromoImageRemove}
          />

          <div>
            <label htmlFor="pr-desc" className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              id="pr-desc"
              rows={2}
              value={promoForm.description}
              onChange={(e) => setPromoForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={promoForm.is_active}
                onChange={(e) => setPromoForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Active
            </label>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setPromoModal(false)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save Promotion</Button>
            </div>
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
        message="Are you sure you want to delete this offer/coupon?"
      />
    </div>
  );
}
