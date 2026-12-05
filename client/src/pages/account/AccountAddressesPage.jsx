import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { LoadingState } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import {
  deleteMyAddress,
  listMyAddresses,
  saveMyAddress,
} from '../../services/storefront/accountService';

const EMPTY_FORM = {
  id: null,
  label: 'Home',
  recipient_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  landmark: '',
  city: '',
  state: 'Karnataka',
  pincode: '',
  delivery_instructions: '',
  is_default: false,
};

export function AccountAddressesPage() {
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await listMyAddresses();
      setAddresses(list);
    } catch {
      setAddresses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveMyAddress(form);
      toast.success('Address saved!');
      setShowForm(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteMyAddress(id);
      toast.info('Address deleted.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to delete address.');
    }
  };

  if (loading) return <LoadingState message="Loading saved addresses..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Saved Addresses</h1>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setShowForm(!showForm);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pinkDeep px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
        >
          <Plus className="h-4 w-4" />
          Add Address
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="grid gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold">Label (Home / Work)</label>
            <input
              type="text"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Recipient Name *</label>
            <input
              type="text"
              required
              value={form.recipient_name}
              onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Phone *</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Pincode *</label>
            <input
              type="text"
              required
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Address Line 1 *</label>
            <input
              type="text"
              required
              value={form.address_line1}
              onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">City *</label>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">State</label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
            />
            Set as default delivery address
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-pinkDeep px-5 py-2.5 text-xs font-semibold text-white"
            >
              {saving ? 'Saving...' : 'Save Address'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-brand-border px-5 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center">
          <MapPin className="mx-auto h-8 w-8 text-brand-pinkDeep" />
          <p className="mt-2 text-sm text-brand-taupe">No saved addresses yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="rounded-2xl border border-brand-border bg-white p-5 shadow-card"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-block rounded-full bg-brand-paleBlush px-2.5 py-0.5 text-[11px] font-semibold text-brand-pinkDeep">
                    {addr.label || 'Address'}
                  </span>
                  {addr.is_default && (
                    <span className="ml-2 text-[11px] font-semibold text-brand-greenDark">
                      Default
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  aria-label="Delete address"
                  className="text-brand-taupe hover:text-brand-error"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 font-heading text-sm font-bold text-brand-chocolate">
                {addr.recipient_name}
              </p>
              <p className="mt-1 text-xs text-brand-charcoal">
                {addr.address_line1}
                {addr.address_line2 ? `, ${addr.address_line2}` : ''}
              </p>
              <p className="text-xs text-brand-charcoal">
                {addr.city}, {addr.state} - {addr.pincode}
              </p>
              <p className="mt-1 text-xs text-brand-taupe">Phone: {addr.phone}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
