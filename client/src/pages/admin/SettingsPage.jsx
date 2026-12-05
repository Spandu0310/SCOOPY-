import { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import defaultLogo from '../../assets/scoopy-bliss-logo.png';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { STORAGE_BUCKETS } from '../../lib/supabase';
import { updateMyAdminProfile } from '../../services/authService';
import {
  getBusinessSettings,
  getShippingSettings,
  saveBusinessSettings,
  saveShippingSettings,
} from '../../services/settingsService';
import { deleteImage, uploadImage } from '../../services/storageService';
import { listTaxRules } from '../../services/taxService';

const INITIAL_SETTINGS = {
  business_name: 'Scoopy Bliss',
  tagline: 'Every Scoop, A Little Happiness!',
  website_title: 'Scoopy Bliss — Ice Creams & Desserts',
  logo_url: '',
  logo_path: '',
  contact_email: '',
  contact_phone: '',
  gstin: '',
  support_hours: '',
  currency: 'INR',
  operating_country: 'India',
  operating_state: 'Karnataka',
  operating_city: '',
  store_address: '',
  store_description: '',
  default_tax_rule_id: '',
  shipping_setting_id: '',
  is_open_for_orders: false,
};

const INITIAL_SHIPPING = {
  delivery_fee: '',
  free_delivery_threshold: '',
  coverage_area: '',
  delivery_notes: '',
  is_delivery_enabled: false,
  is_pickup_enabled: false,
};

export function SettingsPage() {
  const toast = useToast();
  const { user, profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState('business');

  const [form, setForm] = useState(INITIAL_SETTINGS);
  const [shipping, setShipping] = useState(INITIAL_SHIPPING);
  const [taxRules, setTaxRules] = useState([]);
  const [adminProfile, setAdminProfile] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [biz, ship, taxes] = await Promise.all([
        getBusinessSettings(),
        getShippingSettings(),
        listTaxRules(),
      ]);
      setTaxRules(taxes);
      if (biz) {
        setForm({
          business_name: biz.business_name || 'Scoopy Bliss',
          tagline: biz.tagline || 'Every Scoop, A Little Happiness!',
          website_title: biz.website_title || 'Scoopy Bliss — Ice Creams & Desserts',
          logo_url: biz.logo_url || '',
          logo_path: biz.logo_path || '',
          contact_email: biz.contact_email || '',
          contact_phone: biz.contact_phone || '',
          gstin: biz.gstin || '',
          support_hours: biz.support_hours || '',
          currency: biz.currency || 'INR',
          operating_country: biz.operating_country || 'India',
          operating_state: biz.operating_state || 'Karnataka',
          operating_city: biz.operating_city || '',
          store_address: biz.store_address || '',
          store_description: biz.store_description || '',
          default_tax_rule_id: biz.default_tax_rule_id || '',
          shipping_setting_id: biz.shipping_setting_id || '',
          is_open_for_orders: Boolean(biz.is_open_for_orders),
        });
      }
      if (ship) {
        setShipping({
          delivery_fee: ship.delivery_fee ?? '',
          free_delivery_threshold: ship.free_delivery_threshold ?? '',
          coverage_area: ship.coverage_area || '',
          delivery_notes: ship.delivery_notes || '',
          is_delivery_enabled: Boolean(ship.is_delivery_enabled),
          is_pickup_enabled: Boolean(ship.is_pickup_enabled),
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setAdminProfile({
      full_name: profile?.full_name || '',
      phone: profile?.phone || '',
    });
  }, [profile]);

  const handleLogoUpload = async (file) => {
    const oldPath = form.logo_path;
    const { path, publicUrl } = await uploadImage(STORAGE_BUCKETS.BRAND_LOGO, file, 'brand');
    setForm((p) => ({ ...p, logo_url: publicUrl, logo_path: path }));
    if (oldPath && oldPath !== path) {
      await deleteImage(STORAGE_BUCKETS.BRAND_LOGO, oldPath).catch(() => {});
    }
    toast.success('Brand logo uploaded. Click Save Settings to persist.');
  };

  const handleLogoRemove = async () => {
    if (form.logo_path) {
      await deleteImage(STORAGE_BUCKETS.BRAND_LOGO, form.logo_path).catch(() => {});
    }
    setForm((p) => ({ ...p, logo_url: '', logo_path: '' }));
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    if (!form.business_name.trim()) {
      toast.error('Business name is required.');
      return;
    }
    setSaving(true);
    try {
      await saveBusinessSettings(form);
      toast.success('Business & website settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveShipping = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveShippingSettings(shipping);
      setForm((p) => ({ ...p, shipping_setting_id: saved.id }));
      toast.success('Shipping settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdminProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    try {
      await updateMyAdminProfile(user.id, adminProfile);
      await refreshProfile();
      toast.success('Administrator profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading settings..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Settings, Shipping &amp; Admin Profile
          </h2>
          <p className="text-sm text-brand-taupe">
            Configure Scoopy Bliss brand identity, shipping parameters, and your administrator profile. Unconfirmed details remain blank until provided.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'business', label: 'Business & Website' },
            { id: 'shipping', label: 'Shipping Settings' },
            { id: 'profile', label: 'My Admin Profile' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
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

      {tab === 'business' && (
        <form
          onSubmit={handleSaveBusiness}
          className="space-y-6 rounded-2xl border border-brand-border bg-white p-6 shadow-card"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-name" className="mb-1 block text-sm font-medium">Business Name *</label>
              <input
                id="st-name"
                type="text"
                value={form.business_name}
                onChange={(e) => setForm((p) => ({ ...p, business_name: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-tag" className="mb-1 block text-sm font-medium">Tagline</label>
              <input
                id="st-tag"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-webtitle" className="mb-1 block text-sm font-medium">Website Title</label>
              <input
                id="st-webtitle"
                type="text"
                value={form.website_title}
                onChange={(e) => setForm((p) => ({ ...p, website_title: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-taxref" className="mb-1 block text-sm font-medium">Default Tax Rule</label>
              <select
                id="st-taxref"
                value={form.default_tax_rule_id}
                onChange={(e) => setForm((p) => ({ ...p, default_tax_rule_id: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="">Unset / Confirm later</option>
                {taxRules.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <ImageUploader
            label="Brand Logo (Storage Bucket: brand-logo)"
            imageUrl={form.logo_url || defaultLogo}
            allowSvg
            helperText="JPEG, PNG, WebP, or SVG up to 5 MB. Showing supplied Scoopy Bliss logo until replaced."
            onUpload={handleLogoUpload}
            onRemove={form.logo_url ? handleLogoRemove : undefined}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st-email" className="mb-1 block text-sm font-medium">Contact Email</label>
              <input
                id="st-email"
                type="email"
                value={form.contact_email}
                onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
                placeholder="Unconfirmed — leave blank until ready"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-phone" className="mb-1 block text-sm font-medium">Contact Phone</label>
              <input
                id="st-phone"
                type="tel"
                value={form.contact_phone}
                onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
                placeholder="Unconfirmed — leave blank until ready"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-gstin" className="mb-1 block text-sm font-medium">GSTIN (only when registered)</label>
              <input
                id="st-gstin"
                type="text"
                value={form.gstin}
                onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                placeholder="Unconfirmed — leave blank"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-hours" className="mb-1 block text-sm font-medium">Operating / Support Hours</label>
              <input
                id="st-hours"
                type="text"
                value={form.support_hours}
                onChange={(e) => setForm((p) => ({ ...p, support_hours: e.target.value }))}
                placeholder="Unconfirmed — leave blank"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-country" className="mb-1 block text-sm font-medium">Country</label>
              <input
                id="st-country"
                type="text"
                value={form.operating_country}
                onChange={(e) => setForm((p) => ({ ...p, operating_country: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-state" className="mb-1 block text-sm font-medium">State</label>
              <input
                id="st-state"
                type="text"
                value={form.operating_state}
                onChange={(e) => setForm((p) => ({ ...p, operating_state: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-city" className="mb-1 block text-sm font-medium">Operating City</label>
              <input
                id="st-city"
                type="text"
                value={form.operating_city}
                onChange={(e) => setForm((p) => ({ ...p, operating_city: e.target.value }))}
                placeholder="Not yet finalized"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="st-curr" className="mb-1 block text-sm font-medium">Currency</label>
              <input
                id="st-curr"
                type="text"
                value={form.currency}
                onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="st-addr" className="mb-1 block text-sm font-medium">Store Address</label>
            <textarea
              id="st-addr"
              rows={2}
              value={form.store_address}
              onChange={(e) => setForm((p) => ({ ...p, store_address: e.target.value }))}
              placeholder="Not yet finalized"
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-desc" className="mb-1 block text-sm font-medium">Store Information</label>
            <textarea
              id="st-desc"
              rows={3}
              value={form.store_description}
              onChange={(e) => setForm((p) => ({ ...p, store_description: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-brand-border pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-brand-chocolate">
              <input
                type="checkbox"
                checked={form.is_open_for_orders}
                onChange={(e) => setForm((p) => ({ ...p, is_open_for_orders: e.target.checked }))}
                className="h-4 w-4 rounded border-brand-border"
              />
              Store Open for Orders (used in future storefront phase)
            </label>
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Business Settings
            </Button>
          </div>
        </form>
      )}

      {tab === 'shipping' && (
        <form
          onSubmit={handleSaveShipping}
          className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sh-fee" className="mb-1 block text-sm font-medium">Delivery Charge (₹)</label>
              <input
                id="sh-fee"
                type="number"
                step="0.01"
                min="0"
                value={shipping.delivery_fee}
                onChange={(e) => setShipping((p) => ({ ...p, delivery_fee: e.target.value }))}
                placeholder="Unconfirmed — leave blank"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sh-thresh" className="mb-1 block text-sm font-medium">
                Free Delivery Threshold (₹)
              </label>
              <input
                id="sh-thresh"
                type="number"
                step="0.01"
                min="0"
                value={shipping.free_delivery_threshold}
                onChange={(e) => setShipping((p) => ({ ...p, free_delivery_threshold: e.target.value }))}
                placeholder="Unconfirmed — leave blank"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sh-cov" className="mb-1 block text-sm font-medium">
              Delivery Coverage Area / Pincodes
            </label>
            <input
              id="sh-cov"
              type="text"
              value={shipping.coverage_area}
              onChange={(e) => setShipping((p) => ({ ...p, coverage_area: e.target.value }))}
              placeholder="Unconfirmed — city & pincodes to be confirmed"
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="sh-notes" className="mb-1 block text-sm font-medium">Delivery Notes</label>
            <textarea
              id="sh-notes"
              rows={3}
              value={shipping.delivery_notes}
              onChange={(e) => setShipping((p) => ({ ...p, delivery_notes: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={shipping.is_delivery_enabled}
                onChange={(e) => setShipping((p) => ({ ...p, is_delivery_enabled: e.target.checked }))}
              />
              Enable Home Delivery (future checkout)
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={shipping.is_pickup_enabled}
                onChange={(e) => setShipping((p) => ({ ...p, is_pickup_enabled: e.target.checked }))}
              />
              Enable Store Pickup (future option)
            </label>
          </div>

          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Shipping Settings
            </Button>
          </div>
        </form>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveAdminProfile}
          className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card max-w-xl"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-taupe">Administrator Email</label>
            <input
              type="text"
              disabled
              value={profile?.email || user?.email || ''}
              className="w-full rounded-xl border border-brand-border bg-brand-cream/60 px-3.5 py-2.5 text-sm text-brand-taupe"
            />
          </div>
          <div>
            <label htmlFor="ap-name" className="mb-1 block text-sm font-medium">Full Name</label>
            <input
              id="ap-name"
              type="text"
              value={adminProfile.full_name}
              onChange={(e) => setAdminProfile((p) => ({ ...p, full_name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ap-phone" className="mb-1 block text-sm font-medium">Phone</label>
            <input
              id="ap-phone"
              type="tel"
              value={adminProfile.phone}
              onChange={(e) => setAdminProfile((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Update Admin Profile
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
