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
  cod_enabled: false,
  newsletter_enabled: false,
  gst_enabled: false,
  gst_registration_status: 'unregistered',
  razorpay_enabled: false,
  razorpay_mode: 'test',
  enabled_payment_methods: ['upi', 'card', 'netbanking', 'wallet'],
  invoice_prefix: 'SB-INV',
  invoice_next_seq: 1,
  invoice_footer: '',
  customer_invoice_download_enabled: true,
  notification_settings: {
    order_confirmation: true,
    payment_success: true,
    payment_failure: true,
    refund_notice: true,
    admin_payment_alerts: true,
  },
};

const INITIAL_SHIPPING = {
  delivery_fee: '',
  free_delivery_threshold: '',
  coverage_area: '',
  delivery_notes: '',
  is_delivery_enabled: false,
  is_pickup_enabled: false,
  serviceable_pincodes: '',
  delivery_zones: '',
  estimated_delivery_time: '',
  delivery_slots: '',
  delivery_method: 'insulated_local',
};

const TABS = [
  { id: 'business', label: 'A. Business Info' },
  { id: 'payments', label: 'B. Payments' },
  { id: 'gst', label: 'C. GST & Tax' },
  { id: 'invoices', label: 'D. Invoices' },
  { id: 'shipping', label: 'E. Shipping' },
  { id: 'notifications', label: 'F. Notifications' },
  { id: 'profile', label: 'My Profile' },
];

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
          ...INITIAL_SETTINGS,
          ...biz,
          logo_url: biz.logo_url || '',
          logo_path: biz.logo_path || '',
          contact_email: biz.contact_email || '',
          contact_phone: biz.contact_phone || '',
          gstin: biz.gstin || '',
          support_hours: biz.support_hours || '',
          operating_city: biz.operating_city || '',
          store_address: biz.store_address || '',
          store_description: biz.store_description || '',
          default_tax_rule_id: biz.default_tax_rule_id || '',
          shipping_setting_id: biz.shipping_setting_id || '',
          invoice_footer: biz.invoice_footer || '',
          enabled_payment_methods: Array.isArray(biz.enabled_payment_methods)
            ? biz.enabled_payment_methods
            : INITIAL_SETTINGS.enabled_payment_methods,
          notification_settings: {
            ...INITIAL_SETTINGS.notification_settings,
            ...(biz.notification_settings || {}),
          },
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
          serviceable_pincodes: Array.isArray(ship.serviceable_pincodes)
            ? ship.serviceable_pincodes.join(', ')
            : '',
          delivery_zones: Array.isArray(ship.delivery_zones) ? ship.delivery_zones.join(', ') : '',
          estimated_delivery_time: ship.estimated_delivery_time || '',
          delivery_slots: Array.isArray(ship.delivery_slots) ? ship.delivery_slots.join(', ') : '',
          delivery_method: ship.delivery_method || 'insulated_local',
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
      toast.success('Settings saved.');
      await load();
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
      const savedShip = await saveShippingSettings(shipping);
      if (savedShip?.id && form.shipping_setting_id !== savedShip.id) {
        await saveBusinessSettings({ ...form, shipping_setting_id: savedShip.id });
      }
      toast.success('Shipping settings saved.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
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

  const togglePaymentMethod = (method) => {
    setForm((p) => ({
      ...p,
      enabled_payment_methods: p.enabled_payment_methods.includes(method)
        ? p.enabled_payment_methods.filter((m) => m !== method)
        : [...p.enabled_payment_methods, method],
    }));
  };

  if (loading) return <LoadingState message="Loading settings..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Business, Payment, GST &amp; Shipping Settings
          </h2>
          <p className="text-sm text-brand-taupe">
            Manage store configuration, Razorpay &amp; COD options, GST rules, invoices, and delivery zones.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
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

      {/* A. BUSINESS INFO */}
      {tab === 'business' && (
        <form onSubmit={handleSaveBusiness} className="space-y-6 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
            <div>
              <ImageUploader
                label="Brand Logo"
                imageUrl={form.logo_url || defaultLogo}
                onUpload={handleLogoUpload}
                onRemove={form.logo_url ? handleLogoRemove : undefined}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Business Name *</label>
                <input
                  type="text"
                  value={form.business_name}
                  onChange={(e) => setForm((p) => ({ ...p, business_name: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Contact Email</label>
                <input
                  type="email"
                  value={form.contact_email}
                  onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Contact Phone</label>
                <input
                  type="tel"
                  value={form.contact_phone}
                  onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Operating City</label>
                <input
                  type="text"
                  value={form.operating_city}
                  onChange={(e) => setForm((p) => ({ ...p, operating_city: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Registered State</label>
                <input
                  type="text"
                  value={form.operating_state}
                  onChange={(e) => setForm((p) => ({ ...p, operating_state: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Store Address</label>
                <input
                  type="text"
                  value={form.store_address}
                  onChange={(e) => setForm((p) => ({ ...p, store_address: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Store Description</label>
                <textarea
                  rows={2}
                  value={form.store_description}
                  onChange={(e) => setForm((p) => ({ ...p, store_description: e.target.value }))}
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.is_open_for_orders}
                  onChange={(e) => setForm((p) => ({ ...p, is_open_for_orders: e.target.checked }))}
                />
                Store Open for Online Orders
              </label>
            </div>
          </div>
          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Business Info
            </Button>
          </div>
        </form>
      )}

      {/* B. PAYMENT SETTINGS */}
      {tab === 'payments' && (
        <form onSubmit={handleSaveBusiness} className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="rounded-xl bg-brand-paleBlush/60 p-4 text-xs text-brand-chocolate">
            Razorpay Key Secret and Webhook Secret are stored exclusively in Supabase Edge Function Secrets — never displayed or stored in browser settings.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-xl border border-brand-border p-4 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.razorpay_enabled}
                onChange={(e) => setForm((p) => ({ ...p, razorpay_enabled: e.target.checked }))}
              />
              Enable Razorpay Online Payments
            </label>

            <label className="flex items-center gap-2.5 rounded-xl border border-brand-border p-4 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.cod_enabled}
                onChange={(e) => setForm((p) => ({ ...p, cod_enabled: e.target.checked }))}
              />
              Enable Cash on Delivery (COD)
            </label>

            <div>
              <label className="mb-1 block text-xs font-semibold">Razorpay Mode</label>
              <select
                value={form.razorpay_mode}
                onChange={(e) => setForm((p) => ({ ...p, razorpay_mode: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="test">Test Mode (Recommended during setup)</option>
                <option value="live">Live Mode (Requires verified live keys)</option>
              </select>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold">Enabled Razorpay Methods</span>
              <div className="flex flex-wrap gap-2">
                {['upi', 'card', 'netbanking', 'wallet'].map((m) => (
                  <label key={m} className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border px-3 py-1.5 text-xs uppercase">
                    <input
                      type="checkbox"
                      checked={form.enabled_payment_methods.includes(m)}
                      onChange={() => togglePaymentMethod(m)}
                    />
                    {m}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Payment Settings
            </Button>
          </div>
        </form>
      )}

      {/* C. GST SETTINGS */}
      {tab === 'gst' && (
        <form onSubmit={handleSaveBusiness} className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 text-sm font-semibold sm:col-span-2">
              <input
                type="checkbox"
                checked={form.gst_enabled}
                onChange={(e) => setForm((p) => ({ ...p, gst_enabled: e.target.checked }))}
              />
              Enable GST Calculation &amp; Breakdown
            </label>

            <div>
              <label className="mb-1 block text-xs font-semibold">GST Registration Status</label>
              <select
                value={form.gst_registration_status}
                onChange={(e) => setForm((p) => ({ ...p, gst_registration_status: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="unregistered">Unregistered (Issues Retail Receipt)</option>
                <option value="registered">Regular GST Registered (Issues Tax Invoice)</option>
                <option value="composition">Composition Scheme</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">GSTIN (only if registered)</label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                placeholder="15-character GSTIN"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Default Store Tax Rule</label>
              <select
                value={form.default_tax_rule_id}
                onChange={(e) => setForm((p) => ({ ...p, default_tax_rule_id: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="">None (Unset)</option>
                {taxRules.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name} ({Number(tr.cgst_rate) + Number(tr.sgst_rate) + Number(tr.igst_rate)}%)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save GST Settings
            </Button>
          </div>
        </form>
      )}

      {/* D. INVOICE SETTINGS */}
      {tab === 'invoices' && (
        <form onSubmit={handleSaveBusiness} className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Invoice Prefix</label>
              <input
                type="text"
                value={form.invoice_prefix}
                onChange={(e) => setForm((p) => ({ ...p, invoice_prefix: e.target.value.toUpperCase() }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Next Sequence Number</label>
              <input
                type="number"
                min="1"
                value={form.invoice_next_seq}
                onChange={(e) => setForm((p) => ({ ...p, invoice_next_seq: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Invoice Footer Note</label>
              <input
                type="text"
                value={form.invoice_footer}
                onChange={(e) => setForm((p) => ({ ...p, invoice_footer: e.target.value }))}
                placeholder="Thank you for ordering from Scoopy Bliss!"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
              <input
                type="checkbox"
                checked={form.customer_invoice_download_enabled}
                onChange={(e) =>
                  setForm((p) => ({ ...p, customer_invoice_download_enabled: e.target.checked }))
                }
              />
              Allow Customers to Download/Print Paid Order Invoices
            </label>
          </div>
          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Invoice Settings
            </Button>
          </div>
        </form>
      )}

      {/* E. SHIPPING SETTINGS */}
      {tab === 'shipping' && (
        <form onSubmit={handleSaveShipping} className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Base Delivery Fee (INR)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shipping.delivery_fee}
                onChange={(e) => setShipping((p) => ({ ...p, delivery_fee: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Free Delivery Threshold (INR)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shipping.free_delivery_threshold}
                onChange={(e) =>
                  setShipping((p) => ({ ...p, free_delivery_threshold: e.target.value }))
                }
                className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Serviceable Pincodes (comma-separated, leave blank for any)
              </label>
              <input
                type="text"
                value={shipping.serviceable_pincodes}
                onChange={(e) => setShipping((p) => ({ ...p, serviceable_pincodes: e.target.value }))}
                placeholder="560001, 560002"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Estimated Delivery Time</label>
              <input
                type="text"
                value={shipping.estimated_delivery_time}
                onChange={(e) =>
                  setShipping((p) => ({ ...p, estimated_delivery_time: e.target.value }))
                }
                placeholder="30-45 mins (insulated pack)"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Coverage Area &amp; Notes</label>
              <input
                type="text"
                value={shipping.coverage_area}
                onChange={(e) => setShipping((p) => ({ ...p, coverage_area: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-5 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={shipping.is_delivery_enabled}
                  onChange={(e) =>
                    setShipping((p) => ({ ...p, is_delivery_enabled: e.target.checked }))
                  }
                />
                Home Delivery Enabled
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={shipping.is_pickup_enabled}
                  onChange={(e) =>
                    setShipping((p) => ({ ...p, is_pickup_enabled: e.target.checked }))
                  }
                />
                Store Pickup Enabled
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Shipping Settings
            </Button>
          </div>
        </form>
      )}

      {/* F. NOTIFICATIONS */}
      {tab === 'notifications' && (
        <form onSubmit={handleSaveBusiness} className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['order_confirmation', 'Order Confirmation Notifications'],
              ['payment_success', 'Payment Success Notifications'],
              ['payment_failure', 'Payment Failure Alerts'],
              ['refund_notice', 'Refund Processed Notifications'],
              ['admin_payment_alerts', 'Admin Payment & Reconciliation Alerts'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 rounded-xl border border-brand-border p-3.5 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(form.notification_settings[key])}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      notification_settings: {
                        ...p.notification_settings,
                        [key]: e.target.checked,
                      },
                    }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
          <div className="flex justify-end border-t border-brand-border pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Notification Preferences
            </Button>
          </div>
        </form>
      )}

      {/* ADMIN PROFILE */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-xl space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              type="text"
              value={adminProfile.full_name}
              onChange={(e) => setAdminProfile((p) => ({ ...p, full_name: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Phone</label>
            <input
              type="tel"
              value={adminProfile.phone}
              onChange={(e) => setAdminProfile((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" />
            Save Profile
          </Button>
        </form>
      )}
    </div>
  );
}
